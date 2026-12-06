import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  GenerationDependencies,
  PersistDraftInput,
} from "@/lib/blog/generation-workflow";
import { runDailyArticle } from "@/lib/blog/generation";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    prisma: {
      generationRun: {
        create: vi.fn(),
        updateMany: vi.fn(),
        findUniqueOrThrow: vi.fn(),
      },
      $transaction: vi.fn(),
    },
    tx: {
      article: { create: vi.fn() },
      articleEmbedding: { create: vi.fn() },
      generationRun: { updateMany: vi.fn() },
      $executeRaw: vi.fn(),
    },
    generateArticleDraft: vi.fn(),
    generateEmbedding: vi.fn(),
    deps: undefined as GenerationDependencies | undefined,
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/openrouter", () => ({
  generateArticleDraft: mocks.generateArticleDraft,
  generateEmbedding: mocks.generateEmbedding,
}));
vi.mock("@/lib/blog/generation-workflow", () => ({
  generateScheduledArticle: (dependencies: GenerationDependencies) => {
    mocks.deps = dependencies;
    return Promise.resolve({ status: "skipped" });
  },
}));

const runDate = new Date("2026-11-30T00:00:00.000Z");

const draftInput: PersistDraftInput = {
  runId: "run-1",
  runDate,
  draft: {
    title: "My Article",
    summary: "A useful summary.",
    content: "A cited claim. [1]",
    sources: [{ title: "Release notes", url: "https://example.com/release" }],
  },
  embedding: [0.25, -0.5],
  embeddingModel: "embedding-model",
};

async function getDependencies(): Promise<GenerationDependencies> {
  await runDailyArticle();
  if (!mocks.deps) {
    throw new Error("The generation dependencies were not captured");
  }
  return mocks.deps;
}

describe("runDailyArticle configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deps = undefined;
    process.env.OPENROUTER_API_KEY = "test-api-key";
    process.env.OPENROUTER_WRITER_MODEL = "writer-model";
    process.env.OPENROUTER_EMBEDDING_MODEL = "embedding-model";
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "true";
  });

  it("requires all three OpenRouter settings", async () => {
    delete process.env.OPENROUTER_API_KEY;
    await expect(runDailyArticle()).rejects.toThrow(
      "Set OPENROUTER_API_KEY, OPENROUTER_WRITER_MODEL, and OPENROUTER_EMBEDDING_MODEL",
    );

    process.env.OPENROUTER_API_KEY = "test-api-key";
    delete process.env.OPENROUTER_WRITER_MODEL;
    await expect(runDailyArticle()).rejects.toThrow(
      "Set OPENROUTER_API_KEY, OPENROUTER_WRITER_MODEL, and OPENROUTER_EMBEDDING_MODEL",
    );

    process.env.OPENROUTER_WRITER_MODEL = "writer-model";
    delete process.env.OPENROUTER_EMBEDDING_MODEL;
    await expect(runDailyArticle()).rejects.toThrow(
      "Set OPENROUTER_API_KEY, OPENROUTER_WRITER_MODEL, and OPENROUTER_EMBEDDING_MODEL",
    );
    expect(mocks.deps).toBeUndefined();
  });

  it("refuses to enable the billable web-search plugin implicitly", async () => {
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "false";

    await expect(runDailyArticle()).rejects.toThrow(
      "Set OPENROUTER_ENABLE_WEB_SEARCH=true to enable the billable web-search plugin",
    );
    expect(mocks.deps).toBeUndefined();
  });

  it("passes configured providers into the generation workflow", async () => {
    const deps = await getDependencies();

    expect(deps.embeddingModel).toBe("embedding-model");
    await deps.writeArticle("a topic");
    expect(mocks.generateArticleDraft).toHaveBeenCalledWith("a topic", {
      apiKey: "test-api-key",
      model: "writer-model",
      webSearchEnabled: true,
    });

    await deps.embed("text to embed");
    expect(mocks.generateEmbedding).toHaveBeenCalledWith("text to embed", {
      apiKey: "test-api-key",
      model: "embedding-model",
    });
  });
});

describe("daily run claiming", () => {
  let deps: GenerationDependencies;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.OPENROUTER_API_KEY = "test-api-key";
    process.env.OPENROUTER_WRITER_MODEL = "writer-model";
    process.env.OPENROUTER_EMBEDDING_MODEL = "embedding-model";
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "true";
    deps = await getDependencies();
  });

  it("creates a fresh run when the date is still unclaimed", async () => {
    mocks.prisma.generationRun.create.mockResolvedValue({ id: "fresh-run" });

    await expect(deps.claimRun(runDate)).resolves.toEqual({ id: "fresh-run" });
    expect(mocks.prisma.generationRun.create).toHaveBeenCalledWith({
      data: { runDate, status: "running" },
      select: { id: true },
    });
    expect(mocks.prisma.generationRun.updateMany).not.toHaveBeenCalled();
  });

  it("retries a failed or stale run after a unique-constraint collision", async () => {
    const collision = Object.assign(new Error("duplicate date"), {
      code: "P2002",
    });
    mocks.prisma.generationRun.create.mockRejectedValue(collision);
    mocks.prisma.generationRun.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.generationRun.findUniqueOrThrow.mockResolvedValue({
      id: "retried-run",
    });

    await expect(deps.claimRun(runDate)).resolves.toEqual({
      id: "retried-run",
    });
    expect(mocks.prisma.generationRun.updateMany).toHaveBeenCalledWith({
      where: {
        runDate,
        OR: [
          { status: "failed" },
          { status: "running", startedAt: { lt: expect.any(Date) } },
        ],
      },
      data: {
        status: "running",
        attempts: { increment: 1 },
        startedAt: expect.any(Date),
        finishedAt: null,
        error: null,
        articleId: null,
      },
    });
  });

  it("skips the day when a completed run owns the date", async () => {
    mocks.prisma.generationRun.create.mockRejectedValue(
      Object.assign(new Error("duplicate date"), { code: "P2002" }),
    );
    mocks.prisma.generationRun.updateMany.mockResolvedValue({ count: 0 });

    await expect(deps.claimRun(runDate)).resolves.toBeNull();
    expect(mocks.prisma.generationRun.findUniqueOrThrow).not.toHaveBeenCalled();
  });

  it("rethrows unexpected database errors", async () => {
    const failure = new Error("connection lost");
    mocks.prisma.generationRun.create.mockRejectedValue(failure);

    await expect(deps.claimRun(runDate)).rejects.toBe(failure);
    expect(mocks.prisma.generationRun.updateMany).not.toHaveBeenCalled();
  });
});

describe("draft persistence and failure reporting", () => {
  let deps: GenerationDependencies;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.OPENROUTER_API_KEY = "test-api-key";
    process.env.OPENROUTER_WRITER_MODEL = "writer-model";
    process.env.OPENROUTER_EMBEDDING_MODEL = "embedding-model";
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "true";
    deps = await getDependencies();
    mocks.prisma.$transaction.mockImplementation(
      async (callback: (transaction: typeof mocks.tx) => unknown) =>
        callback(mocks.tx),
    );
    mocks.tx.article.create.mockResolvedValue({
      id: "article-1",
      slug: "my-article-2026-11-30",
      title: "My Article",
    });
    mocks.tx.articleEmbedding.create.mockResolvedValue({});
    mocks.tx.$executeRaw.mockResolvedValue(1);
    mocks.tx.generationRun.updateMany.mockResolvedValue({ count: 1 });
  });

  it("persists the draft, sources, vector, and completed run atomically", async () => {
    await expect(deps.persistDraft(draftInput)).resolves.toEqual({
      id: "article-1",
      slug: "my-article-2026-11-30",
      title: "My Article",
    });

    expect(mocks.tx.article.create).toHaveBeenCalledWith({
      data: {
        slug: "my-article-2026-11-30",
        title: "My Article",
        summary: "A useful summary.",
        content: "A cited claim. [1]",
        status: "draft",
        sources: {
          create: [
            {
              position: 0,
              title: "Release notes",
              url: "https://example.com/release",
            },
          ],
        },
      },
      select: { id: true, slug: true, title: true },
    });
    expect(mocks.tx.articleEmbedding.create).toHaveBeenCalledWith({
      data: {
        articleId: "article-1",
        embeddingModel: "embedding-model",
        dimensions: 2,
      },
    });
    expect(mocks.tx.$executeRaw.mock.calls[0]!.slice(1)).toEqual([
      "[0.25,-0.5]",
      "article-1",
      2,
    ]);
    expect(mocks.tx.generationRun.updateMany).toHaveBeenCalledWith({
      where: { id: "run-1", status: "running" },
      data: {
        status: "completed",
        finishedAt: expect.any(Date),
        articleId: "article-1",
      },
    });
  });

  it("rolls back when the vector update affects no rows", async () => {
    mocks.tx.$executeRaw.mockResolvedValue(0);

    await expect(deps.persistDraft(draftInput)).rejects.toThrow(
      "The generated article embedding could not be stored",
    );
    expect(mocks.tx.generationRun.updateMany).not.toHaveBeenCalled();
  });

  it("rejects when the run is no longer active", async () => {
    mocks.tx.generationRun.updateMany.mockResolvedValue({ count: 0 });

    await expect(deps.persistDraft(draftInput)).rejects.toThrow(
      "The daily generation run is no longer active",
    );
  });

  it("records failure messages, truncating long errors", async () => {
    mocks.prisma.generationRun.updateMany.mockResolvedValue({ count: 1 });

    await deps.markFailed("run-1", new Error("x".repeat(1100)));

    expect(mocks.prisma.generationRun.updateMany).toHaveBeenCalledWith({
      where: { id: "run-1", status: "running" },
      data: {
        status: "failed",
        finishedAt: expect.any(Date),
        error: "x".repeat(1000),
      },
    });
  });

  it("uses a fallback message for non-Error failures", async () => {
    mocks.prisma.generationRun.updateMany.mockResolvedValue({ count: 1 });

    await deps.markFailed("run-1", "something went wrong");

    expect(mocks.prisma.generationRun.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          error: "Unknown article generation error",
        }),
      }),
    );
  });

  it("throws when the failed run could not be recorded", async () => {
    mocks.prisma.generationRun.updateMany.mockResolvedValue({ count: 0 });

    await expect(deps.markFailed("run-1", new Error("boom"))).rejects.toThrow(
      "The failed daily generation run could not be recorded",
    );
  });
});
