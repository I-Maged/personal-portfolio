import { describe, expect, it, vi } from "vitest";
import {
  generateScheduledArticle,
  type GenerationDependencies,
} from "@/lib/blog/generation-workflow";
import type { ArticleDraft } from "@/lib/blog/article";

const draft: ArticleDraft = {
  title: "A useful developer update",
  summary: "A concise summary of the update.",
  content: "The update helps developers ship reliable software. [1]",
  sources: [{ title: "Release notes", url: "https://example.com/release" }],
};

function createDependencies(
  overrides: Partial<GenerationDependencies> = {},
): GenerationDependencies {
  return {
    embeddingModel: "test-embedding-model",
    claimRun: vi.fn(async () => ({ id: "run-id" })),
    writeArticle: vi.fn(async () => draft),
    embed: vi.fn(async () => [0.1, -0.2]),
    persistDraft: vi.fn(async () => ({
      id: "article-id",
      slug: "developer-update-2026-11-30",
      title: draft.title,
    })),
    markFailed: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe("generateScheduledArticle", () => {
  it("does not generate a second article when the daily run is already claimed", async () => {
    const dependencies = createDependencies({
      claimRun: vi.fn(async () => null),
    });

    await expect(
      generateScheduledArticle(
        dependencies,
        new Date("2026-11-30T10:00:00.000Z"),
      ),
    ).resolves.toEqual({ status: "skipped" });
    expect(dependencies.writeArticle).not.toHaveBeenCalled();
    expect(dependencies.persistDraft).not.toHaveBeenCalled();
  });

  it("writes, embeds, and persists one cited draft for the claimed date", async () => {
    const dependencies = createDependencies();

    const result = await generateScheduledArticle(
      dependencies,
      new Date("2026-11-30T10:00:00.000Z"),
    );

    expect(result).toMatchObject({
      status: "completed",
      article: { id: "article-id" },
    });
    expect(dependencies.writeArticle).toHaveBeenCalledOnce();
    expect(dependencies.embed).toHaveBeenCalledWith(
      `${draft.title}\n${draft.summary}\n${draft.content}`,
    );
    expect(dependencies.persistDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: "run-id",
        runDate: new Date("2026-11-30T00:00:00.000Z"),
        draft,
        embedding: [0.1, -0.2],
      }),
    );
  });

  it("marks the claimed run failed and rethrows provider errors", async () => {
    const failure = new Error("Embedding provider unavailable");
    const dependencies = createDependencies({
      embed: vi.fn(async () => {
        throw failure;
      }),
    });

    await expect(
      generateScheduledArticle(
        dependencies,
        new Date("2026-11-30T10:00:00.000Z"),
      ),
    ).rejects.toBe(failure);
    expect(dependencies.markFailed).toHaveBeenCalledWith("run-id", failure);
    expect(dependencies.persistDraft).not.toHaveBeenCalled();
  });
});
