import { beforeEach, describe, expect, it, vi } from "vitest";
import { reembedAllArticles, upsertArticleEmbedding } from "@/lib/blog/reembed";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    findMany: vi.fn(),
    transaction: vi.fn(),
    executeRaw: vi.fn(),
    embedText: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    article: { findMany: mocks.findMany },
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/lib/embeddings/provider", () => ({
  embedText: mocks.embedText,
}));

const articles = [
  {
    id: "draft-1",
    status: "draft",
    title: "Draft title",
    summary: "Draft summary",
    content: "Draft content",
  },
  {
    id: "published-1",
    status: "published",
    title: "Published title",
    summary: "Published summary",
    content: "Published content",
  },
  {
    id: "archived-1",
    status: "archived",
    title: "Archived title",
    summary: "Archived summary",
    content: "Archived content",
  },
];

type UpsertArgs = {
  articleId: string;
  vector: string;
  model: string;
  dimensions: number;
};

function installInMemoryUpsert(store: Map<string, UpsertArgs>) {
  mocks.executeRaw.mockImplementation(
    async (
      _strings: TemplateStringsArray,
      articleId: string,
      vector: string,
      model: string,
      dimensions: number,
    ) => {
      store.set(articleId, { articleId, vector, model, dimensions });
      return 1;
    },
  );
}

describe("upsertArticleEmbedding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.transaction.mockImplementation(
      async (callback: (transaction: unknown) => unknown) =>
        callback({ $executeRaw: mocks.executeRaw }),
    );
    mocks.executeRaw.mockResolvedValue(1);
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "@cf/baai/bge-m3",
    });
  });

  it("embeds the supplied text and upserts the vector in its own transaction", async () => {
    await upsertArticleEmbedding("article-1", "Title\nSummary\nContent");

    expect(mocks.embedText).toHaveBeenCalledWith("Title\nSummary\nContent");
    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.executeRaw).toHaveBeenCalledOnce();

    const [strings, articleId, vector, model, dimensions] =
      mocks.executeRaw.mock.calls[0]!;
    const sql = Array.from(strings as string[]).join(" ");
    expect(sql).toContain("INSERT INTO public.article_embeddings");
    expect(sql).toContain("ON CONFLICT (article_id) DO UPDATE SET");
    expect(articleId).toBe("article-1");
    expect(vector).toBe("[0.25,-0.5]");
    expect(model).toBe("@cf/baai/bge-m3");
    expect(dimensions).toBe(2);
  });

  it("reuses a supplied transaction and prepared embedding without opening another transaction", async () => {
    const transaction = { $executeRaw: mocks.executeRaw };

    await upsertArticleEmbedding(
      "article-2",
      "ignored when prepared",
      transaction as never,
      { embedding: [0.75, 0.125], model: "prepared-model" },
    );

    expect(mocks.embedText).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.executeRaw).toHaveBeenCalledOnce();
    expect(mocks.executeRaw.mock.calls[0]![2]).toBe("[0.75,0.125]");
    expect(mocks.executeRaw.mock.calls[0]![3]).toBe("prepared-model");
  });

  it("fails loudly when the stored vector is not confirmed", async () => {
    mocks.executeRaw.mockResolvedValue(0);

    await expect(
      upsertArticleEmbedding("article-3", "Title\nSummary\nContent"),
    ).rejects.toThrow("vector could not be stored");
  });
});

describe("reembedAllArticles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findMany.mockResolvedValue(articles);
    mocks.transaction.mockImplementation(
      async (callback: (transaction: unknown) => unknown) =>
        callback({ $executeRaw: mocks.executeRaw }),
    );
    mocks.executeRaw.mockResolvedValue(1);
    mocks.embedText.mockResolvedValue({
      embedding: [0.25, -0.5],
      model: "@cf/baai/bge-m3",
    });
  });

  it("re-embeds every article regardless of status and reports counts per status", async () => {
    const result = await reembedAllArticles();

    expect(mocks.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        status: true,
        title: true,
        summary: true,
        content: true,
      },
      orderBy: { createdAt: "asc" },
    });
    expect(mocks.embedText).toHaveBeenCalledTimes(3);
    expect(mocks.embedText).toHaveBeenNthCalledWith(
      1,
      "Draft title\nDraft summary\nDraft content",
    );
    expect(mocks.embedText).toHaveBeenNthCalledWith(
      2,
      "Published title\nPublished summary\nPublished content",
    );
    expect(mocks.embedText).toHaveBeenNthCalledWith(
      3,
      "Archived title\nArchived summary\nArchived content",
    );
    expect(mocks.transaction).toHaveBeenCalledTimes(3);
    expect(mocks.executeRaw).toHaveBeenCalledTimes(3);
    expect(result).toEqual({
      processed: 3,
      failed: [],
      byStatus: { draft: 1, published: 1, archived: 1 },
    });
  });

  it("upserts each vector in its own transaction instead of inserting duplicates", async () => {
    await reembedAllArticles();

    const [strings, articleId, vector, model, dimensions] =
      mocks.executeRaw.mock.calls[0]!;
    const sql = Array.from(strings as string[]).join(" ");
    expect(sql).toContain("INSERT INTO public.article_embeddings");
    expect(sql).toContain("ON CONFLICT (article_id) DO UPDATE SET");
    expect(sql).toContain("embedding = EXCLUDED.embedding");
    expect(sql).toContain("embedding_model = EXCLUDED.embedding_model");
    expect(sql).toContain("dimensions = EXCLUDED.dimensions");
    expect(articleId).toBe("draft-1");
    expect(vector).toBe("[0.25,-0.5]");
    expect(model).toBe("@cf/baai/bge-m3");
    expect(dimensions).toBe(2);
  });

  it("is idempotent on a second run and updates rows in place", async () => {
    const store = new Map<string, UpsertArgs>();
    installInMemoryUpsert(store);

    const firstRun = await reembedAllArticles();
    expect(firstRun.processed).toBe(3);
    expect(store.size).toBe(3);
    expect(store.get("published-1")).toMatchObject({
      vector: "[0.25,-0.5]",
      model: "@cf/baai/bge-m3",
    });

    mocks.embedText.mockResolvedValue({
      embedding: [0.75, 0.125],
      model: "replacement-model",
    });

    const secondRun = await reembedAllArticles();
    expect(secondRun).toEqual({
      processed: 3,
      failed: [],
      byStatus: { draft: 1, published: 1, archived: 1 },
    });
    expect(store.size).toBe(3);
    expect(store.get("published-1")).toMatchObject({
      vector: "[0.75,0.125]",
      model: "replacement-model",
    });
    expect(mocks.transaction).toHaveBeenCalledTimes(6);
  });

  it("continues after per-article failures and reports ids and reasons", async () => {
    mocks.embedText.mockImplementation(async (text: string) => {
      if (text.startsWith("Published")) {
        throw new Error("provider unavailable");
      }
      return { embedding: [0.1, 0.2], model: "@cf/baai/bge-m3" };
    });

    await expect(reembedAllArticles()).resolves.toEqual({
      processed: 2,
      failed: [{ id: "published-1", reason: "provider unavailable" }],
      byStatus: { draft: 1, published: 0, archived: 1 },
    });
    expect(mocks.transaction).toHaveBeenCalledTimes(2);
  });

  it("propagates fatal errors when articles cannot be listed", async () => {
    const failure = new Error("database unavailable");
    mocks.findMany.mockRejectedValue(failure);

    await expect(reembedAllArticles()).rejects.toBe(failure);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
