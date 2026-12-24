import type { ArticleDraft } from "@/lib/blog/article";
import type { EmbeddingResult } from "@/lib/embeddings/provider";

const DAILY_TOPICS = [
  "AI tools and models that affect software developers",
  "software engineering practices and programming languages",
  "developer tools and open-source projects",
  "cloud infrastructure and platform engineering",
  "practical applications of AI in software development",
];

type ClaimedRun = { id: string };
type GeneratedArticle = { id: string; slug: string; title: string };

export type PersistDraftInput = {
  runId: string;
  runDate: Date;
  draft: ArticleDraft;
  embedding: number[];
  embeddingModel: string;
};

export type GenerationDependencies = {
  claimRun: (runDate: Date) => Promise<ClaimedRun | null>;
  writeArticle: (topic: string) => Promise<ArticleDraft>;
  embed: (text: string) => Promise<EmbeddingResult>;
  persistDraft: (input: PersistDraftInput) => Promise<GeneratedArticle>;
  markFailed: (runId: string, error: unknown) => Promise<void>;
};

export type GenerationResult =
  { status: "skipped" } | { status: "completed"; article: GeneratedArticle };

function getRunDate(now: Date): Date {
  if (Number.isNaN(now.getTime())) {
    throw new Error("Generation time is invalid");
  }

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

function getDailyTopic(runDate: Date): string {
  const dayNumber = Math.floor(runDate.getTime() / 86_400_000);
  return DAILY_TOPICS[dayNumber % DAILY_TOPICS.length]!;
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
    const draft = await dependencies.writeArticle(getDailyTopic(runDate));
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
