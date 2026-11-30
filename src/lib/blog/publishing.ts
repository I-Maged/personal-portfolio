export function assertPublishableEmbedding(
  embedding: { isReady: boolean; dimensions: number } | undefined,
): void {
  if (!embedding?.isReady || embedding.dimensions <= 0) {
    throw new Error(
      "This article must have a valid embedding before publishing",
    );
  }
}
