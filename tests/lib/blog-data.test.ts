import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getPublishedArticle,
  listAdminDrafts,
  listPublishedArticles,
  listRecentGenerationRuns,
  searchPublishedArticles,
} from "@/lib/blog/data";

const { mocks } = vi.hoisted(() => ({
  mocks: {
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
    mocks.articleFindMany.mockResolvedValue([]);
    mocks.articleFindFirst.mockResolvedValue(null);
    mocks.runFindMany.mockResolvedValue([]);
    mocks.queryRaw.mockResolvedValue([]);
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "test-embedding-model",
    });
  });

  it("lists only published articles with their sources", async () => {
    const articles = [{ id: "a-1", slug: "one" }];
    mocks.articleFindMany.mockResolvedValue(articles);

    await expect(listPublishedArticles()).resolves.toBe(articles);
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
      take: 30,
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
      const [strings, vector, query, model, dimensions, minSimilarity, limit] =
        mocks.queryRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toContain("WHERE articles.status = 'published'");
      expect(sql).toContain("AND article_embeddings.embedding_model =");
      expect(sql).toContain("WHERE similarity >=");
      expect(sql).toContain("ORDER BY similarity DESC");
      expect(sql).toContain("LIMIT");
      expect(vector).toBe("[0.25,-0.5]");
      expect(query).toBe("runtime updates");
      expect(model).toBe("test-embedding-model");
      expect(dimensions).toBe(2);
      expect(minSimilarity).toBe(0.5);
      expect(limit).toBe(5);
    });

    it("accepts keyword matches even when similarity is below the cutoff", async () => {
      await searchPublishedArticles("develop");

      const [strings, , query] = mocks.queryRaw.mock.calls[0]!;
      const sql = Array.from(strings as string[]).join(" ");
      expect(sql).toContain("websearch_to_tsquery");
      expect(sql).toContain("OR keyword_rank >= 0.01");
      expect(query).toBe("develop");
    });

    it("uses the configured minimum similarity", async () => {
      process.env.SEARCH_MIN_SIMILARITY = "0.4";

      await searchPublishedArticles("runtime");

      expect(mocks.queryRaw.mock.calls[0]![5]).toBe(0.4);
    });

    it("falls back to the default similarity for invalid configuration", async () => {
      process.env.SEARCH_MIN_SIMILARITY = "not-a-number";

      await searchPublishedArticles("runtime");

      expect(mocks.queryRaw.mock.calls[0]![5]).toBe(0.5);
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
