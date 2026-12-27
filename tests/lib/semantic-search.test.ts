import { beforeEach, describe, expect, it, vi } from "vitest";
import { probePublishedArticles } from "@/lib/blog/semantic-search";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    embedText: vi.fn(),
  },
}));

vi.mock("@/lib/embeddings/provider", () => ({
  embedText: mocks.embedText,
}));

describe("probePublishedArticles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "test-embedding-model",
    });
  });

  it("ranks the top three through the shared semantic query without excluding low similarities", async () => {
    const results = [
      {
        id: "a-1",
        slug: "one",
        title: "One",
        summary: "Summary",
        published_at: new Date("2026-11-30T00:00:00.000Z"),
        similarity: 0.31,
      },
    ];
    const queryRaw = vi.fn().mockResolvedValue(results);
    const client = { $queryRaw: queryRaw } as never;

    await expect(
      probePublishedArticles(client, "  runtime updates  "),
    ).resolves.toBe(results);

    expect(mocks.embedText).toHaveBeenCalledWith("runtime updates");
    expect(queryRaw).toHaveBeenCalledOnce();
    const [strings, model, dimensions, vector, query, minSimilarity, limit] =
      queryRaw.mock.calls[0]!;
    const sql = Array.from(strings as string[]).join(" ");
    expect(sql).toContain("LEFT JOIN public.article_embeddings");
    expect(sql).not.toContain("INNER JOIN public.article_embeddings");
    expect(sql).toMatch(/CASE\s+WHEN article_embeddings\.embedding_model =/);
    expect(sql).toContain("article_embeddings.dimensions =");
    expect(sql).toMatch(/ELSE NULL\s+END AS similarity/);
    expect(sql).toContain("WHERE articles.status = 'published'");
    expect(sql).toContain("OR keyword_rank >= 0.01");
    expect(sql).toContain("ORDER BY similarity DESC NULLS LAST");
    expect(sql).not.toMatch(/ORDER BY similarity DESC(?! NULLS LAST)/);
    expect(sql).toContain("LIMIT");
    expect(vector).toBe("[0.25,-0.5]");
    expect(query).toBe("runtime updates");
    expect(model).toBe("test-embedding-model");
    expect(dimensions).toBe(2);
    expect(minSimilarity).toBeLessThan(-1);
    expect(limit).toBe(3);
  });

  it("keeps an article findable by keyword when its only embedding uses a different model", async () => {
    const keywordOnly = {
      id: "a-old",
      slug: "old-model",
      title: "Runtime updates",
      summary: "A release summary.",
      published_at: new Date("2026-11-30T00:00:00.000Z"),
      similarity: null,
    };
    const queryRaw = vi.fn().mockResolvedValue([keywordOnly]);
    const client = { $queryRaw: queryRaw } as never;

    await expect(
      probePublishedArticles(client, "runtime updates"),
    ).resolves.toEqual([keywordOnly]);

    const [strings] = queryRaw.mock.calls[0]!;
    const sql = Array.from(strings as string[]).join(" ");
    expect(sql).toContain("LEFT JOIN public.article_embeddings");
    expect(sql).not.toContain("INNER JOIN public.article_embeddings");
    expect(sql.match(/embedding_model =/g)).toHaveLength(1);
    expect(sql).toMatch(
      /CASE\s+WHEN article_embeddings\.embedding_model =[\s\S]*?THEN 1 - \(article_embeddings\.embedding <=>[\s\S]*?ELSE NULL\s+END AS similarity/,
    );
    expect(sql).toContain("ts_rank(");
    expect(
      sql.slice(sql.indexOf("WHERE articles.status"), sql.indexOf("SELECT id")),
    ).not.toContain("embedding_model");
    expect(sql).toContain("OR keyword_rank >= 0.01");
    expect(sql).toContain("ORDER BY similarity DESC NULLS LAST");
  });
});
