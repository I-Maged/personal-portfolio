export function createArticleSlug(title: string, runDate: Date): string {
  if (Number.isNaN(runDate.getTime())) {
    throw new Error("Article run date is invalid");
  }

  const titleSlug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");

  return `${titleSlug || "tech-article"}-${runDate.toISOString().slice(0, 10)}`;
}

export function serializeEmbedding(embedding: number[]): string {
  if (
    embedding.length === 0 ||
    !embedding.every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  ) {
    throw new Error("Embedding must contain finite values");
  }

  return JSON.stringify(embedding);
}
