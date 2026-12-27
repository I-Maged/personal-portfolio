import type { PrismaClient } from "@/generated/prisma/client";
import { embedText } from "@/lib/embeddings/provider";
import { serializeEmbedding } from "@/lib/blog/storage";
import { MAX_SEARCH_QUERY_LENGTH } from "@/lib/blog/search-query";

export type SemanticSearchResult = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  published_at: Date;
  similarity: number | null;
};

export type SemanticSearchClient = Pick<PrismaClient, "$queryRaw">;

export const PROBE_RESULT_LIMIT = 3;

// Cosine similarity is bounded to [-1, 1], so this admits every embedded article
// while keeping the production similarity and keyword predicates intact.
const PROBE_MIN_SIMILARITY = -2;

export async function findPublishedArticleMatches(
  client: SemanticSearchClient,
  query: string,
  {
    minSimilarity,
    limit,
  }: {
    minSimilarity: number;
    limit: number;
  },
) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }
  if (normalizedQuery.length > MAX_SEARCH_QUERY_LENGTH) {
    throw new Error(
      `Search query must be ${MAX_SEARCH_QUERY_LENGTH} characters or fewer`,
    );
  }

  const { embedding, model } = await embedText(normalizedQuery);
  const vector = serializeEmbedding(embedding);

  return client.$queryRaw<SemanticSearchResult[]>`
    WITH matches AS (
      SELECT
        articles.id,
        articles.slug,
        articles.title,
        articles.summary,
        articles.published_at,
        CASE
          WHEN article_embeddings.embedding_model = ${model}
            AND article_embeddings.dimensions = ${embedding.length}
            AND article_embeddings.embedding IS NOT NULL
          THEN 1 - (article_embeddings.embedding <=> ${vector}::extensions.vector)
          ELSE NULL
        END AS similarity,
        ts_rank(
          to_tsvector('english', articles.title || ' ' || articles.summary),
          websearch_to_tsquery('english', ${normalizedQuery})
        ) AS keyword_rank
      FROM public.articles AS articles
      LEFT JOIN public.article_embeddings AS article_embeddings
        ON article_embeddings.article_id = articles.id
      WHERE articles.status = 'published'
        AND articles.published_at IS NOT NULL
    )
    SELECT id, slug, title, summary, published_at, similarity
    FROM matches
    WHERE similarity >= ${minSimilarity}
      OR keyword_rank >= 0.01
    ORDER BY similarity DESC NULLS LAST
    LIMIT ${limit}
  `;
}

export async function probePublishedArticles(
  client: SemanticSearchClient,
  query: string,
) {
  return findPublishedArticleMatches(client, query, {
    minSimilarity: PROBE_MIN_SIMILARITY,
    limit: PROBE_RESULT_LIMIT,
  });
}
