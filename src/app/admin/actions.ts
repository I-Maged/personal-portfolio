"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { assertPublishableEmbedding } from "@/lib/blog/publishing";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
