import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { embedText, type EmbeddingResult } from "@/lib/embeddings/provider";
import { prisma } from "@/lib/prisma";
import { serializeEmbedding } from "@/lib/blog/storage";

export type ReembedFailure = {
  id: string;
  reason: string;
};

export type ReembedResult = {
  processed: number;
  failed: ReembedFailure[];
  byStatus: Record<string, number>;
};

export type ArticleEmbedding = EmbeddingResult;

type EmbeddingTransaction = {
  $executeRaw: Prisma.TransactionClient["$executeRaw"];
};

function describeError(error: unknown): string {
  return (
    error instanceof Error ? error.message : "Unknown re-embedding error"
  ).slice(0, 500);
}

export function buildArticleEmbeddingText(article: {
  title: string;
  summary: string;
  content: string;
}): string {
  return `${article.title}\n${article.summary}\n${article.content}`;
}

export async function embedArticleText(
  text: string,
): Promise<ArticleEmbedding> {
  return embedText(text);
}

export async function upsertArticleEmbedding(
  articleId: string,
  text: string,
  transaction?: Prisma.TransactionClient,
  prepared?: ArticleEmbedding,
): Promise<void> {
  const { embedding, model } = prepared ?? (await embedArticleText(text));
  const vector = serializeEmbedding(embedding);

  const store = async (client: EmbeddingTransaction) => {
    const affected = await client.$executeRaw`
      INSERT INTO public.article_embeddings (
        article_id,
        embedding,
        embedding_model,
        dimensions
      )
      VALUES (
        ${articleId}::uuid,
        ${vector}::extensions.vector,
        ${model},
        ${embedding.length}
      )
      ON CONFLICT (article_id) DO UPDATE SET
        embedding = EXCLUDED.embedding,
        embedding_model = EXCLUDED.embedding_model,
        dimensions = EXCLUDED.dimensions
    `;
    if (affected !== 1) {
      throw new Error("The re-embedded article vector could not be stored");
    }
  };

  if (transaction) {
    await store(transaction);
    return;
  }

  await prisma.$transaction((client) => store(client));
}

export async function reembedAllArticles(): Promise<ReembedResult> {
  const articles = await prisma.article.findMany({
    select: {
      id: true,
      status: true,
      title: true,
      summary: true,
      content: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const byStatus: Record<string, number> = {
    draft: 0,
    published: 0,
    archived: 0,
  };
  const failed: ReembedFailure[] = [];
  let processed = 0;

  for (const article of articles) {
    try {
      const text = buildArticleEmbeddingText(article);
      const prepared = await embedArticleText(text);

      await prisma.$transaction(async (transaction) => {
        await upsertArticleEmbedding(article.id, text, transaction, prepared);
      });

      processed += 1;
      byStatus[article.status] = (byStatus[article.status] ?? 0) + 1;
    } catch (error) {
      failed.push({ id: article.id, reason: describeError(error) });
    }
  }

  return { processed, failed, byStatus };
}
