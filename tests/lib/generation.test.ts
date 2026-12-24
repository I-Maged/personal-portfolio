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
    claimRun: vi.fn(async () => ({ id: "run-id" })),
    writeArticle: vi.fn(async () => ({
      status: "written" as const,
      draft,
    })),
    embed: vi.fn(async () => ({
      embedding: [0.1, -0.2],
      model: "test-embedding-model",
    })),
    persistDraft: vi.fn(async () => ({
      id: "article-id",
      slug: "developer-update-2026-11-30",
      title: draft.title,
    })),
    markSkipped: vi.fn(async () => undefined),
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
    expect(dependencies.writeArticle).toHaveBeenCalledWith();
    expect(dependencies.embed).toHaveBeenCalledWith(
      `${draft.title}\n${draft.summary}\n${draft.content}`,
    );
    expect(dependencies.persistDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: "run-id",
        runDate: new Date("2026-11-30T00:00:00.000Z"),
        draft,
        embedding: [0.1, -0.2],
        embeddingModel: "test-embedding-model",
      }),
    );
  });

  it("marks the claimed run skipped with the reason and writes no article when the gate chooses none", async () => {
    const reason = "No recent item fits the developer beat.";
    const dependencies = createDependencies({
      writeArticle: vi.fn(async () => ({
        status: "skipped" as const,
        reason,
      })),
    });

    await expect(
      generateScheduledArticle(
        dependencies,
        new Date("2026-11-30T10:00:00.000Z"),
      ),
    ).resolves.toEqual({ status: "skipped", reason });
    expect(dependencies.markSkipped).toHaveBeenCalledWith("run-id", reason);
    expect(dependencies.markFailed).not.toHaveBeenCalled();
    expect(dependencies.embed).not.toHaveBeenCalled();
    expect(dependencies.persistDraft).not.toHaveBeenCalled();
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

  it("rejects an invalid generation time before claiming a run", async () => {
    const dependencies = createDependencies();

    await expect(
      generateScheduledArticle(dependencies, new Date("not a date")),
    ).rejects.toThrow("Generation time is invalid");
    expect(dependencies.claimRun).not.toHaveBeenCalled();
  });

  it("normalizes the run date to UTC midnight", async () => {
    const dependencies = createDependencies();

    await generateScheduledArticle(
      dependencies,
      new Date("2026-11-30T23:59:59.000Z"),
    );

    expect(dependencies.claimRun).toHaveBeenCalledWith(
      new Date("2026-11-30T00:00:00.000Z"),
    );
  });

  it("reports both errors when marking the run failed also fails", async () => {
    const failure = new Error("Writing failed");
    const markFailure = new Error("Database unavailable");
    const dependencies = createDependencies({
      writeArticle: vi.fn(async () => {
        throw failure;
      }),
      markFailed: vi.fn(async () => {
        throw markFailure;
      }),
    });

    let caught: unknown;
    try {
      await generateScheduledArticle(
        dependencies,
        new Date("2026-11-30T10:00:00.000Z"),
      );
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AggregateError);
    const aggregate = caught as AggregateError;
    expect(aggregate.errors).toEqual([failure, markFailure]);
    expect(aggregate.message).toBe(
      "Article generation failed and the run status could not be recorded",
    );
  });
});
