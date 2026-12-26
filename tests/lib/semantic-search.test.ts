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
    const [strings, vector, query, model, dimensions, minSimilarity, limit] =
      queryRaw.mock.calls[0]!;
    const sql = Array.from(strings as string[]).join(" ");
    expect(sql).toContain("WHERE articles.status = 'published'");
    expect(sql).toContain("AND article_embeddings.embedding_model =");
    expect(sql).toContain("WHERE similarity >=");
    expect(sql).toContain("OR keyword_rank >= 0.01");
    expect(sql).toContain("ORDER BY similarity DESC");
    expect(sql).toContain("LIMIT");
    expect(vector).toBe("[0.25,-0.5]");
    expect(query).toBe("runtime updates");
    expect(model).toBe("test-embedding-model");
    expect(dimensions).toBe(2);
    expect(minSimilarity).toBeLessThan(-1);
    expect(limit).toBe(3);
  });
});
