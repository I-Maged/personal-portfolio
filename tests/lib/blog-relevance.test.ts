import { describe, expect, it } from "vitest";
import { formatSimilarityScore, getRelevanceLabel } from "@/lib/blog/relevance";

describe("getRelevanceLabel", () => {
  it("describes a high similarity as a strong match", () => {
    expect(getRelevanceLabel(0.62)).toBe("Strong match");
  });

  it("describes a borderline similarity as a possible match", () => {
    expect(getRelevanceLabel(0.55)).toBe("Possible match");
  });

  it("describes a low similarity as a weak match", () => {
    expect(getRelevanceLabel(0.36)).toBe("Weak match");
  });

  it("treats a non-finite similarity as a weak match", () => {
    expect(getRelevanceLabel(Number.NaN)).toBe("Weak match");
  });

  it("treats a missing similarity as a weak match", () => {
    expect(getRelevanceLabel(null)).toBe("Weak match");
  });
});

describe("formatSimilarityScore", () => {
  it("rounds a similarity to two decimals", () => {
    expect(formatSimilarityScore(0.1717)).toBe("0.17");
  });

  it("pads a short decimal to two places", () => {
    expect(formatSimilarityScore(0.4)).toBe("0.40");
  });

  it("uses a fallback for a non-finite similarity", () => {
    expect(formatSimilarityScore(Number.NaN)).toBe("—");
  });

  it("uses a fallback for a missing similarity", () => {
    expect(formatSimilarityScore(null)).toBe("—");
  });
});
