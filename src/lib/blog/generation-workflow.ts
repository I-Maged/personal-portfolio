import type { ArticleDraft } from "@/lib/blog/article";
import type { EmbeddingResult } from "@/lib/embeddings/provider";

type ClaimedRun = { id: string };
type GeneratedArticle = { id: string; slug: string; title: string };

export type ArticleWriteResult =
  | { status: "written"; draft: ArticleDraft }
  | { status: "skipped"; reason: string };

export type PersistDraftInput = {
  runId: string;
  runDate: Date;
  draft: ArticleDraft;
  embedding: number[];
  embeddingModel: string;
};

export type GenerationDependencies = {
  claimRun: (runDate: Date) => Promise<ClaimedRun | null>;
  writeArticle: () => Promise<ArticleWriteResult>;
  embed: (text: string) => Promise<EmbeddingResult>;
  persistDraft: (input: PersistDraftInput) => Promise<GeneratedArticle>;
  markSkipped: (runId: string, reason: string) => Promise<void>;
  markFailed: (runId: string, error: unknown) => Promise<void>;
};

export type GenerationResult =
  | { status: "skipped"; reason?: string }
  | { status: "completed"; article: GeneratedArticle };

function getRunDate(now: Date): Date {
  if (Number.isNaN(now.getTime())) {
    throw new Error("Generation time is invalid");
  }

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export async function generateScheduledArticle(
  dependencies: GenerationDependencies,
  now: Date = new Date(),
): Promise<GenerationResult> {
  const runDate = getRunDate(now);
  const run = await dependencies.claimRun(runDate);
  if (!run) {
    return { status: "skipped" };
  }

  try {
    const writeResult = await dependencies.writeArticle();
    if (writeResult.status === "skipped") {
      await dependencies.markSkipped(run.id, writeResult.reason);
      return { status: "skipped", reason: writeResult.reason };
    }

    const draft = writeResult.draft;
    const { embedding, model } = await dependencies.embed(
      `${draft.title}\n${draft.summary}\n${draft.content}`,
    );
    const article = await dependencies.persistDraft({
      runId: run.id,
      runDate,
      draft,
      embedding,
      embeddingModel: model,
    });

    return { status: "completed", article };
  } catch (error) {
    try {
      await dependencies.markFailed(run.id, error);
    } catch (markFailedError) {
      throw new AggregateError(
        [error, markFailedError],
        "Article generation failed and the run status could not be recorded",
      );
    }

    throw error;
  }
}
