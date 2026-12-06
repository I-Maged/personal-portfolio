import "server-only";
import { cacheLife } from "next/cache";
import { generateEmbedding } from "@/lib/openrouter";
import { prisma } from "@/lib/prisma";
import { serializeEmbedding } from "@/lib/blog/storage";

export async function listPublishedArticles() {
  return prisma.article.findMany({
    where: { status: "published" },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      createdAt: true,
      publishedAt: true,
      sources: {
        select: {
          id: true,
          title: true,
          url: true,
        },
      },
    },
    orderBy: { publishedAt: "desc" },
    take: 30,
  });
}

export async function getPublishedArticle(slug: string) {
  "use cache";
  cacheLife("minutes");
  return prisma.article.findFirst({
    where: { slug, status: "published" },
    include: {
      sources: {
        select: {
          id: true,
          title: true,
          url: true,
        },
        orderBy: { position: "asc" },
      },
    },
  });
}

export type SemanticSearchResult = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  published_at: Date;
  similarity: number;
};

export async function searchPublishedArticles(query: string) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }
  if (normalizedQuery.length > 300) {
    throw new Error("Search query must be 300 characters or fewer");
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_EMBEDDING_MODEL;
  if (!apiKey || !model) {
    throw new Error(
      "Semantic search requires OPENROUTER_API_KEY and OPENROUTER_EMBEDDING_MODEL",
    );
  }

  const embedding = await generateEmbedding(normalizedQuery, { apiKey, model });
  const vector = serializeEmbedding(embedding);

  return prisma.$queryRaw<SemanticSearchResult[]>`
    SELECT
      articles.id,
      articles.slug,
      articles.title,
      articles.summary,
      articles.published_at,
      1 - (article_embeddings.embedding <=> ${vector}::extensions.vector) AS similarity
    FROM public.articles AS articles
    INNER JOIN public.article_embeddings AS article_embeddings
      ON article_embeddings.article_id = articles.id
    WHERE articles.status = 'published'
      AND articles.published_at IS NOT NULL
      AND article_embeddings.embedding_model = ${model}
      AND article_embeddings.dimensions = ${embedding.length}
      AND article_embeddings.embedding IS NOT NULL
    ORDER BY article_embeddings.embedding <=> ${vector}::extensions.vector
    LIMIT 10
  `;
}

export async function listAdminDrafts() {
  return prisma.article.findMany({
    where: { status: "draft" },
    include: {
      sources: {
        select: {
          id: true,
          title: true,
          url: true,
        },
        orderBy: { position: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}

export async function listRecentGenerationRuns() {
  return prisma.generationRun.findMany({
    include: {
      article: {
        select: { id: true, title: true, slug: true },
      },
    },
    orderBy: { startedAt: "desc" },
    take: 7,
  });
}
