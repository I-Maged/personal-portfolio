import { describe, expect, it } from "vitest";
import { assertPublishableEmbedding } from "@/lib/blog/publishing";

describe("assertPublishableEmbedding", () => {
  it("rejects a missing or empty embedding", () => {
    expect(() => assertPublishableEmbedding(undefined)).toThrow(
      "valid embedding",
    );
    expect(() =>
      assertPublishableEmbedding({ isReady: false, dimensions: 384 }),
    ).toThrow("valid embedding");
    expect(() =>
      assertPublishableEmbedding({ isReady: true, dimensions: 0 }),
    ).toThrow("valid embedding");
  });

  it("allows publication when a non-empty embedding is stored", () => {
    expect(() =>
      assertPublishableEmbedding({ isReady: true, dimensions: 384 }),
    ).not.toThrow();
  });
});
