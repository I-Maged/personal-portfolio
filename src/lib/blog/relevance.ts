export type RelevanceLabel = "Strong match" | "Possible match" | "Weak match";

export function formatSimilarityScore(similarity: number): string {
  if (!Number.isFinite(similarity)) {
    return "—";
  }
  return similarity.toFixed(2);
}

export function getRelevanceLabel(similarity: number): RelevanceLabel {
  if (!Number.isFinite(similarity)) {
    return "Weak match";
  }
  if (similarity >= 0.35) {
    return "Strong match";
  }
  if (similarity >= 0.12) {
    return "Possible match";
  }
  return "Weak match";
}
