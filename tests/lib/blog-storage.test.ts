import { describe, expect, it } from "vitest";
import {
  createArticleSlug,
  serializeEmbedding,
} from "@/lib/blog/storage";

describe("createArticleSlug", () => {
  it("adds the scheduled date to make generated article slugs stable and unique", () => {
    expect(
      createArticleSlug(
        "Why Small Models Matter",
        new Date("2026-11-30T10:00:00.000Z"),
      ),
    ).toBe("why-small-models-matter-2026-11-30");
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
  });
});
