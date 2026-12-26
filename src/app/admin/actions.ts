"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { embedText } from "@/lib/embeddings/provider";
import { assertPublishableEmbedding } from "@/lib/blog/publishing";
import {
  buildArticleEmbeddingText,
  upsertArticleEmbedding,
} from "@/lib/blog/reembed";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type UpdateDraftResult = { ok: true } | { ok: false; error: string };

const TITLE_MAX_LENGTH = 180;
const SUMMARY_MAX_LENGTH = 500;

function readTrimmedField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validateDraftFields(input: {
  title: string;
  summary: string;
  content: string;
}): string | null {
  if (!input.title) {
    return "Title is required";
  }
  if (input.title.length > TITLE_MAX_LENGTH) {
    return `Title must be at most ${TITLE_MAX_LENGTH} characters`;
  }
  if (!input.summary) {
    return "Summary is required";
  }
  if (input.summary.length > SUMMARY_MAX_LENGTH) {
    return `Summary must be at most ${SUMMARY_MAX_LENGTH} characters`;
  }
  if (!input.content) {
    return "Content is required";
  }
  return null;
}

function describeUpdateError(error: unknown): string {
  return error instanceof Error ? error.message : "Could not update the draft";
}

function getArticleId(formData: FormData): string {
  const articleId = formData.get("articleId");
  if (
    typeof articleId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      articleId,
    )
  ) {
    throw new Error("A valid article ID is required");
  }
  return articleId;
}

export async function publishDraft(formData: FormData): Promise<void> {
  await requireAdmin();
  const articleId = getArticleId(formData);

  const slug = await prisma.$transaction(async (transaction) => {
    const embeddings = await transaction.$queryRaw<
      { isReady: boolean; dimensions: number }[]
    >`
      SELECT
        embedding IS NOT NULL AS "isReady",
        dimensions
      FROM public.article_embeddings
      WHERE article_id = ${articleId}::uuid
      FOR UPDATE
    `;

    assertPublishableEmbedding(embeddings[0]);

    const result = await transaction.article.updateMany({
      where: { id: articleId, status: "draft" },
      data: { status: "published", publishedAt: new Date() },
    });
    if (result.count !== 1) {
      throw new Error("The draft is no longer available to publish");
    }

    const article = await transaction.article.findUniqueOrThrow({
      where: { id: articleId },
      select: { slug: true },
    });
    return article.slug;
  });

  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin");
}

export async function archiveDraft(formData: FormData): Promise<void> {
  await requireAdmin();
  const articleId = getArticleId(formData);

  const result = await prisma.article.updateMany({
    where: { id: articleId, status: "draft" },
    data: { status: "archived" },
  });
  if (result.count !== 1) {
    throw new Error("The draft is no longer available to archive");
  }

  revalidatePath("/admin");
}

export async function updateDraft(
  formData: FormData,
): Promise<UpdateDraftResult> {
  await requireAdmin();
  const articleId = getArticleId(formData);

  const title = readTrimmedField(formData, "title");
  const summary = readTrimmedField(formData, "summary");
  const content = readTrimmedField(formData, "content");
  const validationError = validateDraftFields({ title, summary, content });
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const embeddingText = buildArticleEmbeddingText({
    title,
    summary,
    content,
  });

  let prepared: Awaited<ReturnType<typeof embedText>>;
  try {
    prepared = await embedText(embeddingText);
  } catch (error) {
    return { ok: false, error: describeUpdateError(error) };
  }

  try {
    const slug = await prisma.$transaction(async (transaction) => {
      const result = await transaction.article.updateMany({
        where: { id: articleId, status: { in: ["draft", "published"] } },
        data: { title, summary, content },
      });
      if (result.count !== 1) {
        throw new Error("The article is no longer available to edit");
      }

      const article = await transaction.article.findUniqueOrThrow({
        where: { id: articleId },
        select: { slug: true },
      });

      await upsertArticleEmbedding(
        articleId,
        embeddingText,
        transaction,
        prepared,
      );

      return article.slug;
    });

    revalidatePath("/admin");
    revalidatePath("/blog");
    revalidatePath(`/blog/${slug}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: describeUpdateError(error) };
  }
}

export async function logoutAdmin(): Promise<void> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error("Could not sign out of the admin account", {
      cause: error,
    });
  }
  revalidatePath("/admin");
}
