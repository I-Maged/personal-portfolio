import "server-only";
import { cacheLife } from "next/cache";
import { prisma } from "@/lib/prisma";
import { findPublishedArticleMatches } from "@/lib/blog/semantic-search";
import { SEARCH_RESULT_LIMIT } from "@/lib/blog/search-query";
import { clampPage, getPageCount } from "@/lib/blog/pagination";

export type { SemanticSearchResult } from "@/lib/blog/semantic-search";

export const PAGE_SIZE = 8;

export async function countPublishedArticles() {
  return prisma.article.count({
    where: { status: "published" },
  });
}

function findPublishedArticleSlice(page: number, pageSize: number) {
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
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
}

export async function listPublishedArticles({
  page,
  pageSize,
}: {
  page: number;
  pageSize: number;
}) {
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1
      ? Math.trunc(pageSize)
      : PAGE_SIZE;
  const requestedPage = Number.isFinite(page)
    ? Math.max(1, Math.trunc(page))
    : 1;

  const [total, firstAttemptArticles] = await Promise.all([
    countPublishedArticles(),
    findPublishedArticleSlice(requestedPage, safePageSize),
  ]);
  const pageCount = getPageCount(total, safePageSize);
  const effectivePage = clampPage(requestedPage, pageCount);
  const articles =
    total === 0 || effectivePage === requestedPage
      ? firstAttemptArticles
      : await findPublishedArticleSlice(effectivePage, safePageSize);

  return { articles, total, pageCount };
}

export async function listPublishedArticleSitemapEntries() {
  return prisma.article.findMany({
    where: { status: "published" },
    select: { slug: true, publishedAt: true },
    orderBy: { publishedAt: "desc" },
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

export const DEFAULT_MIN_SIMILARITY = 0.44;

function readMinSimilarity(): number {
  const configured = process.env.SEARCH_MIN_SIMILARITY;
  if (configured === undefined || configured.trim() === "") {
    return DEFAULT_MIN_SIMILARITY;
  }

  const value = Number(configured);
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    return DEFAULT_MIN_SIMILARITY;
  }

  return value;
}

export async function searchPublishedArticles(query: string) {
  return findPublishedArticleMatches(prisma, query, {
    minSimilarity: readMinSimilarity(),
    limit: SEARCH_RESULT_LIMIT,
  });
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

export async function listAdminPublishedArticles() {
  return prisma.article.findMany({
    where: { status: "published" },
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
    orderBy: { publishedAt: "desc" },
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
