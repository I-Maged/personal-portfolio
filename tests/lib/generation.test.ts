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
    writeArticle: vi.fn(async () => draft),
    embed: vi.fn(async () => ({
      embedding: [0.1, -0.2],
      model: "test-embedding-model",
    })),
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
        embeddingModel: "test-embedding-model",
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

  it("rotates the daily topic across dates but keeps it stable within a UTC day", async () => {
    const first = createDependencies();
    const second = createDependencies();
    const sameDayLater = createDependencies();
    const knownTopics = [
      "AI tools and models that affect software developers",
      "software engineering practices and programming languages",
      "developer tools and open-source projects",
      "cloud infrastructure and platform engineering",
      "practical applications of AI in software development",
    ];

    await generateScheduledArticle(first, new Date("2026-11-30T01:00:00.000Z"));
    await generateScheduledArticle(
      second,
      new Date("2026-12-01T01:00:00.000Z"),
    );
    await generateScheduledArticle(
      sameDayLater,
      new Date("2026-11-30T22:00:00.000Z"),
    );

    const firstTopic = vi.mocked(first.writeArticle).mock.calls[0]![0];
    const secondTopic = vi.mocked(second.writeArticle).mock.calls[0]![0];
    const sameDayTopic = vi.mocked(sameDayLater.writeArticle).mock.calls[0]![0];

    expect(knownTopics).toContain(firstTopic);
    expect(knownTopics).toContain(secondTopic);
    expect(firstTopic).not.toBe(secondTopic);
    expect(sameDayTopic).toBe(firstTopic);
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
