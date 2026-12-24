import "server-only";
import type { ArticleWriteResult } from "@/lib/blog/generation-workflow";
import { writeDailyArticleFromFeeds } from "@/lib/blog/daily-writer";
import { embedText } from "@/lib/embeddings/provider";
import { prisma } from "@/lib/prisma";
import { createArticleSlug, serializeEmbedding } from "@/lib/blog/storage";
import {
  generateScheduledArticle,
  type GenerationDependencies,
  type GenerationResult,
  type PersistDraftInput,
} from "@/lib/blog/generation-workflow";

function isUniqueConstraintError(error: unknown): error is { code: "P2002" } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

async function claimDailyRun(runDate: Date): Promise<{ id: string } | null> {
  try {
    return await prisma.generationRun.create({
      data: { runDate, status: "running" },
      select: { id: true },
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }
  }

  const now = new Date();
  const staleBefore = new Date(now.getTime() - 10 * 60 * 1000);
  const retry = await prisma.generationRun.updateMany({
    where: {
      runDate,
      OR: [
        { status: "failed" },
        { status: "running", startedAt: { lt: staleBefore } },
      ],
    },
    data: {
      status: "running",
      attempts: { increment: 1 },
      startedAt: now,
      finishedAt: null,
      error: null,
      articleId: null,
    },
  });

  if (retry.count === 0) {
    return null;
  }

  return prisma.generationRun.findUniqueOrThrow({
    where: { runDate },
    select: { id: true },
  });
}

async function persistDraft(
  input: PersistDraftInput,
): Promise<{ id: string; slug: string; title: string }> {
  const vector = serializeEmbedding(input.embedding);
  const slug = createArticleSlug(input.draft.title, input.runDate);

  return prisma.$transaction(async (transaction) => {
    const article = await transaction.article.create({
      data: {
        slug,
        title: input.draft.title,
        summary: input.draft.summary,
        content: input.draft.content,
        status: "draft",
        sources: {
          create: input.draft.sources.map((source, position) => ({
            position,
            title: source.title,
            url: source.url,
          })),
        },
      },
      select: { id: true, slug: true, title: true },
    });

    await transaction.articleEmbedding.create({
      data: {
        articleId: article.id,
        embeddingModel: input.embeddingModel,
        dimensions: input.embedding.length,
      },
    });

    const updatedEmbeddings = await transaction.$executeRaw`
      UPDATE public.article_embeddings
      SET embedding = ${vector}::extensions.vector
      WHERE article_id = ${article.id}::uuid
        AND dimensions = ${input.embedding.length}
    `;
    if (updatedEmbeddings !== 1) {
      throw new Error("The generated article embedding could not be stored");
    }

    const completedRuns = await transaction.generationRun.updateMany({
      where: { id: input.runId, status: "running" },
      data: {
        status: "completed",
        finishedAt: new Date(),
        articleId: article.id,
      },
    });
    if (completedRuns.count !== 1) {
      throw new Error("The daily generation run is no longer active");
    }

    return article;
  });
}

async function markRunSkipped(runId: string, reason: string): Promise<void> {
  const result = await prisma.generationRun.updateMany({
    where: { id: runId, status: "running" },
    data: {
      status: "skipped",
      finishedAt: new Date(),
      error: reason.slice(0, 1000),
    },
  });

  if (result.count !== 1) {
    throw new Error("The skipped daily generation run could not be recorded");
  }
}

async function markRunFailed(runId: string, error: unknown): Promise<void> {
  const result = await prisma.generationRun.updateMany({
    where: { id: runId, status: "running" },
    data: {
      status: "failed",
      finishedAt: new Date(),
      error:
        error instanceof Error
          ? error.message.slice(0, 1000)
          : "Unknown article generation error",
    },
  });

  if (result.count !== 1) {
    throw new Error("The failed daily generation run could not be recorded");
  }
}

export async function runDailyArticle(): Promise<GenerationResult> {
  const dependencies: GenerationDependencies = {
    claimRun: claimDailyRun,
    writeArticle: () => writeDailyArticleFromFeeds(),
    embed: embedText,
    persistDraft,
    markSkipped: markRunSkipped,
    markFailed: markRunFailed,
  };

  return generateScheduledArticle(dependencies);
}

export type { ArticleWriteResult };
