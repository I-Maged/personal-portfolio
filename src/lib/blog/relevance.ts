export type RelevanceLabel = "Strong match" | "Possible match" | "Weak match";

export function formatSimilarityScore(similarity: number | null): string {
  if (similarity === null || !Number.isFinite(similarity)) {
    return "—";
  }
  return similarity.toFixed(2);
}

export function getRelevanceLabel(similarity: number | null): RelevanceLabel {
  if (similarity === null || !Number.isFinite(similarity)) {
    return "Weak match";
  }
  if (similarity >= 0.6) {
    return "Strong match";
  }
  if (similarity >= 0.45) {
    return "Possible match";
  }
  return "Weak match";
}
