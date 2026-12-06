import { describe, expect, it } from "vitest";
import { createArticleSlug, serializeEmbedding } from "@/lib/blog/storage";

const runDate = new Date("2026-11-30T10:00:00.000Z");

describe("createArticleSlug", () => {
  it("adds the scheduled date to make generated article slugs stable and unique", () => {
    expect(createArticleSlug("Why Small Models Matter", runDate)).toBe(
      "why-small-models-matter-2026-11-30",
    );
  });

  it("uses the UTC calendar date of the run, not the local timestamp", () => {
    expect(
      createArticleSlug(
        "Why Small Models Matter",
        new Date("2026-11-30T23:30:00.000Z"),
      ),
    ).toBe("why-small-models-matter-2026-11-30");
  });

  it("throws on an invalid run date", () => {
    expect(() => createArticleSlug("A title", new Date("not a date"))).toThrow(
      "Article run date is invalid",
    );
  });

  it("strips accents and collapses punctuation and whitespace", () => {
    expect(createArticleSlug("Café  Résumé — revisited!", runDate)).toBe(
      "cafe-resume-revisited-2026-11-30",
    );
    expect(createArticleSlug("---Hello,   World! / Test---", runDate)).toBe(
      "hello-world-test-2026-11-30",
    );
  });

  it("limits the title portion to 100 characters without a trailing hyphen", () => {
    expect(createArticleSlug("a".repeat(150), runDate)).toBe(
      `${"a".repeat(100)}-2026-11-30`,
    );
    expect(
      createArticleSlug(`${"a".repeat(99)}-${"b".repeat(50)}`, runDate),
    ).toBe(`${"a".repeat(99)}-2026-11-30`);
  });

  it("falls back to a generic slug when the title has no alphanumeric characters", () => {
    expect(createArticleSlug("", runDate)).toBe("tech-article-2026-11-30");
    expect(createArticleSlug("!!!", runDate)).toBe("tech-article-2026-11-30");
  });
});

describe("serializeEmbedding", () => {
  it("formats finite values as a pgvector literal", () => {
    expect(serializeEmbedding([0.25, -0.5])).toBe("[0.25,-0.5]");
  });

  it("rejects empty or non-finite vectors before SQL execution", () => {
    expect(() => serializeEmbedding([])).toThrow(
      "Embedding must contain finite values",
    );
    expect(() => serializeEmbedding([0.1, Number.POSITIVE_INFINITY])).toThrow(
      "Embedding must contain finite values",
    );
    expect(() => serializeEmbedding([Number.NaN])).toThrow(
      "Embedding must contain finite values",
    );
  });

  it("rejects vectors containing non-numeric values", () => {
    expect(() => serializeEmbedding([0.1, "0.2" as unknown as number])).toThrow(
      "Embedding must contain finite values",
    );
    expect(() => serializeEmbedding([null as unknown as number])).toThrow(
      "Embedding must contain finite values",
    );
  });
});
