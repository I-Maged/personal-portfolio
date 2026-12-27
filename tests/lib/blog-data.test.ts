import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_MIN_SIMILARITY,
  getPublishedArticle,
  listAdminDrafts,
  listAdminPublishedArticles,
  listPublishedArticles,
  listPublishedArticleSitemapEntries,
  listRecentGenerationRuns,
  PAGE_SIZE,
  searchPublishedArticles,
} from "@/lib/blog/data";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    articleCount: vi.fn(),
    articleFindMany: vi.fn(),
    articleFindFirst: vi.fn(),
    runFindMany: vi.fn(),
    queryRaw: vi.fn(),
    embedText: vi.fn(),
    cacheLife: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    article: {
      count: mocks.articleCount,
      findMany: mocks.articleFindMany,
      findFirst: mocks.articleFindFirst,
    },
    generationRun: { findMany: mocks.runFindMany },
    $queryRaw: mocks.queryRaw,
  },
}));

vi.mock("@/lib/embeddings/provider", () => ({
  embedText: mocks.embedText,
}));

vi.mock("next/cache", () => ({ cacheLife: mocks.cacheLife }));

describe("blog data access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.SEARCH_MIN_SIMILARITY;
    mocks.articleCount.mockResolvedValue(0);
    mocks.articleFindMany.mockResolvedValue([]);
    mocks.articleFindFirst.mockResolvedValue(null);
    mocks.runFindMany.mockResolvedValue([]);
    mocks.queryRaw.mockResolvedValue([]);
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "test-embedding-model",
    });
  });

  it("lists published articles with their sources using the shared page size", async () => {
    const articles = [{ id: "a-1", slug: "one" }];
    mocks.articleCount.mockResolvedValue(1);
    mocks.articleFindMany.mockResolvedValue(articles);

    await expect(
      listPublishedArticles({ page: 1, pageSize: PAGE_SIZE }),
    ).resolves.toEqual({ articles, total: 1, pageCount: 1 });
    expect(PAGE_SIZE).toBe(8);
    expect(mocks.articleCount).toHaveBeenCalledWith({
      where: { status: "published" },
    });
    expect(mocks.articleFindMany).toHaveBeenCalledWith({
      where: { status: "published" },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        createdAt: true,
        publishedAt: true,
        sources: { select: { id: true, title: true, url: true } },
      },
      orderBy: { publishedAt: "desc" },
      skip: 0,
      take: 8,
    });
  });

  describe("listPublishedArticles slicing", () => {
    const pool = Array.from({ length: 44 }, (_, index) => ({
      id: `a-${index + 1}`,
      slug: `article-${index + 1}`,
      title: `Article ${index + 1}`,
      summary: `Summary ${index + 1}`,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      publishedAt: new Date(Date.UTC(2026, 0, 44 - index)),
      sources: [],
    }));

    function mockPool(articles: typeof pool) {
      mocks.articleCount.mockResolvedValue(articles.length);
      mocks.articleFindMany.mockImplementation(
        ({ skip, take }: { skip: number; take: number }) =>
          Promise.resolve(articles.slice(skip, skip + take)),
      );
    }

    it("returns the first eight articles newest-first on page one", async () => {
      mockPool(pool);

      const result = await listPublishedArticles({
        page: 1,
        pageSize: PAGE_SIZE,
      });

      expect(result.articles.map((article) => article.id)).toEqual([
        "a-1",
        "a-2",
        "a-3",
        "a-4",
        "a-5",
        "a-6",
        "a-7",
        "a-8",
      ]);
      expect(result.total).toBe(44);
      expect(result.pageCount).toBe(6);
    });

    it("returns the next eight articles on page two", async () => {
      mockPool(pool);

      const result = await listPublishedArticles({
        page: 2,
        pageSize: PAGE_SIZE,
      });

      expect(result.articles.map((article) => article.id)).toEqual([
        "a-9",
        "a-10",
        "a-11",
        "a-12",
        "a-13",
        "a-14",
        "a-15",
        "a-16",
      ]);
      expect(mocks.articleFindMany).toHaveBeenCalledOnce();
      expect(mocks.articleFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 8, take: 8 }),
      );
    });

    it.each([
      [0, 0],
      [1, 1],
      [8, 1],
      [9, 2],
      [44, 6],
    ])(
      "reports total and page count for %i articles",
      async (total, pageCount) => {
        mockPool(pool.slice(0, total));

        const result = await listPublishedArticles({
          page: 1,
          pageSize: PAGE_SIZE,
        });

        expect(result.total).toBe(total);
        expect(result.pageCount).toBe(pageCount);
        expect(result.articles).toHaveLength(Math.min(total, PAGE_SIZE));
      },
    );

    it.each([0, -1])(
      "treats page %i as the first page",
      async (requestedPage) => {
        mockPool(pool);

        const result = await listPublishedArticles({
          page: requestedPage,
          pageSize: PAGE_SIZE,
        });

        expect(result.articles[0]?.id).toBe("a-1");
        expect(mocks.articleFindMany).toHaveBeenCalledWith(
          expect.objectContaining({ skip: 0, take: 8 }),
        );
      },
    );

    it("clamps a page beyond the end to the last page", async () => {
      mockPool(pool);

      const result = await listPublishedArticles({
        page: 99,
        pageSize: PAGE_SIZE,
      });

      expect(result.total).toBe(44);
      expect(result.pageCount).toBe(6);
      expect(result.articles.map((article) => article.id)).toEqual([
        "a-41",
        "a-42",
        "a-43",
        "a-44",
      ]);
      expect(mocks.articleFindMany).toHaveBeenLastCalledWith(
        expect.objectContaining({ skip: 40, take: 8 }),
      );
    });
  });

  it("loads one published article with sources ordered by position", async () => {
    const article = { id: "a-1", slug: "one" };
    mocks.articleFindFirst.mockResolvedValue(article);

    await expect(getPublishedArticle("one")).resolves.toBe(article);
    expect(mocks.articleFindFirst).toHaveBeenCalledWith({
      where: { slug: "one", status: "published" },
      include: {
        sources: {
          select: { id: true, title: true, url: true },
          orderBy: { position: "asc" },
        },
      },
    });
    expect(mocks.cacheLife).toHaveBeenCalledWith("minutes");
  });

  describe("searchPublishedArticles", () => {
    it("skips embedding and SQL for an empty query", async () => {
      await expect(searchPublishedArticles("   ")).resolves.toEqual([]);
      expect(mocks.embedText).not.toHaveBeenCalled();
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("rejects queries longer than 300 characters", async () => {
      await expect(searchPublishedArticles("x".repeat(301))).rejects.toThrow(
        "Search query must be 300 characters or fewer",
      );
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("propagates embedding provider configuration errors without running SQL", async () => {
      mocks.embedText.mockRejectedValue(
        new Error("Cloudflare embedding configuration is incomplete"),
      );

      await expect(searchPublishedArticles("runtime")).rejects.toThrow(
        "Cloudflare embedding configuration is incomplete",
      );
      expect(mocks.queryRaw).not.toHaveBeenCalled();
    });

    it("embeds the trimmed query and restricts SQL to published, matching vectors", async () => {
      const results = [
        {
          id: "a-1",
          slug: "one",
          title: "One",
          summary: "Summary",
          published_at: new Date("2026-11-30T00:00:00.000Z"),
          similarity: 0.9,
        },
      ];
      mocks.queryRaw.mockResolvedValue(results);

      await expect(
        searchPublishedArticles("  runtime updates  "),
      ).resolves.toBe(results);

      expect(mocks.embedText).toHaveBeenCalledWith("runtime updates");
      expect(mocks.queryRaw).toHaveBeenCalledOnce();
      const [strings, model, dimensions, vector, query, minSimilarity, limit] =
        mocks.queryRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toContain("WHERE articles.status = 'published'");
      expect(sql).toContain("LEFT JOIN public.article_embeddings");
      expect(sql).toMatch(/CASE\s+WHEN article_embeddings\.embedding_model =/);
      expect(sql).toContain("WHERE similarity >=");
      expect(sql).toContain("ORDER BY similarity DESC NULLS LAST");
      expect(sql).toContain("LIMIT");
      expect(vector).toBe("[0.25,-0.5]");
      expect(query).toBe("runtime updates");
      expect(model).toBe("test-embedding-model");
      expect(dimensions).toBe(2);
      expect(minSimilarity).toBe(DEFAULT_MIN_SIMILARITY);
      expect(limit).toBe(5);
    });

    it("uses the measured default minimum similarity when the environment variable is unset", async () => {
      expect(DEFAULT_MIN_SIMILARITY).toBe(0.44);

      await searchPublishedArticles("runtime");

      expect(mocks.queryRaw.mock.calls[0]![5]).toBe(0.44);
    });

    it("accepts keyword matches even when similarity is below the cutoff", async () => {
      await searchPublishedArticles("develop");

      const [strings, , , , query] = mocks.queryRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toContain("websearch_to_tsquery");
      expect(sql).toContain("OR keyword_rank >= 0.01");
      expect(query).toBe("develop");
    });

    it("keeps the similarity threshold and keyword fallback together in the production query", async () => {
      process.env.SEARCH_MIN_SIMILARITY = "0.42";

      await searchPublishedArticles("runtime updates");

      const [strings, , , , , minSimilarity, limit] =
        mocks.queryRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toMatch(
        /WHERE similarity >=\s+OR keyword_rank >= 0\.01\s+ORDER BY similarity DESC NULLS LAST\s+LIMIT/,
      );
      expect(minSimilarity).toBe(0.42);
      expect(limit).toBe(5);
    });

    it("uses the configured minimum similarity", async () => {
      process.env.SEARCH_MIN_SIMILARITY = "0.4";

      await searchPublishedArticles("runtime");

      expect(mocks.queryRaw.mock.calls[0]![5]).toBe(0.4);
    });

    it("falls back to the default similarity for invalid configuration", async () => {
      process.env.SEARCH_MIN_SIMILARITY = "not-a-number";

      await searchPublishedArticles("runtime");

      expect(mocks.queryRaw.mock.calls[0]![5]).toBe(DEFAULT_MIN_SIMILARITY);
    });
  });

  it("lists every published article slug and date for the sitemap", async () => {
    const entries = [
      { slug: "one", publishedAt: new Date("2026-12-25T10:00:00.000Z") },
    ];
    mocks.articleFindMany.mockResolvedValue(entries);

    await expect(listPublishedArticleSitemapEntries()).resolves.toBe(entries);
    expect(mocks.articleFindMany).toHaveBeenCalledWith({
      where: { status: "published" },
      select: { slug: true, publishedAt: true },
      orderBy: { publishedAt: "desc" },
    });
  });

  it("lists the newest drafts with ordered sources", async () => {
    const drafts = [{ id: "d-1" }];
    mocks.articleFindMany.mockResolvedValue(drafts);

    await expect(listAdminDrafts()).resolves.toBe(drafts);
    expect(mocks.articleFindMany).toHaveBeenCalledWith({
      where: { status: "draft" },
      include: {
        sources: {
          select: { id: true, title: true, url: true },
          orderBy: { position: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
  });

  it("lists the newest published articles with ordered sources for editing", async () => {
    const published = [{ id: "p-1" }];
    mocks.articleFindMany.mockResolvedValue(published);

    await expect(listAdminPublishedArticles()).resolves.toBe(published);
    expect(mocks.articleFindMany).toHaveBeenCalledWith({
      where: { status: "published" },
      include: {
        sources: {
          select: { id: true, title: true, url: true },
          orderBy: { position: "asc" },
        },
      },
      orderBy: { publishedAt: "desc" },
      take: 30,
    });
  });

  it("lists the seven most recent generation runs with article summaries", async () => {
    const runs = [{ id: "r-1" }];
    mocks.runFindMany.mockResolvedValue(runs);

    await expect(listRecentGenerationRuns()).resolves.toBe(runs);
    expect(mocks.runFindMany).toHaveBeenCalledWith({
      include: { article: { select: { id: true, title: true, slug: true } } },
      orderBy: { startedAt: "desc" },
      take: 7,
    });
  });
});
