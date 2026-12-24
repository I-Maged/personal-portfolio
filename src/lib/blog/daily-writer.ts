import "server-only";
import type { ArticleWriteResult } from "@/lib/blog/generation-workflow";
import { collectDailySource } from "@/lib/feeds/collect";
import { resolveFeedSources } from "@/lib/feeds/sources";
import { prisma } from "@/lib/prisma";
import {
  generateArticleDraft,
  selectRelevantCandidates,
} from "@/lib/writers/provider";

function formatSkipped(
  skipped: Array<{ item: { url: string }; reason: string }>,
): string {
  return (
    skipped.map((entry) => `${entry.item.url} (${entry.reason})`).join(", ") ||
    "none"
  );
}

export async function writeDailyArticleFromFeeds(): Promise<ArticleWriteResult> {
  const result = await collectDailySource({
    feedSources: resolveFeedSources(),
    now: new Date(),
    selectRelevantCandidates,
    loadUsedUrls: async (urls) => {
      const used = await prisma.articleSource.findMany({
        where: { url: { in: urls } },
        select: { url: true },
      });
      return new Set(used.map((entry) => entry.url));
    },
  });

  if (result.status === "skipped") {
    console.info(
      `Daily source selection skipped. Gate reason: ${result.reason}. Skipped candidates: ${formatSkipped(
        result.skipped,
      )}`,
    );
    return { status: "skipped", reason: result.reason };
  }

  const failedAttempts = result.attempts
    .filter(
      (attempt): attempt is Extract<typeof attempt, { status: "failed" }> =>
        attempt.status === "failed",
    )
    .map((attempt) => `${attempt.item.url} (${attempt.reason})`);

  console.info(
    `Daily source selection: ${result.selectionReason}. Gate choices: ${result.gateChoices
      .map((item, index) => `${index + 1}. ${item.url}`)
      .join(", ")}. Extraction failures: ${
      failedAttempts.join(", ") || "none"
    }. Skipped candidates: ${formatSkipped(result.skipped)}`,
  );

  const draft = await generateArticleDraft({
    topic: result.topic,
    source: {
      title: result.item.title,
      url: result.item.url,
      feedName: result.item.feedName,
      publishedAt: result.item.publishedAt.toISOString(),
      text: result.text,
    },
  });

  return { status: "written", draft };
}
