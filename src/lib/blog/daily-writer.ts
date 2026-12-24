import "server-only";
import type { ArticleDraft } from "@/lib/blog/article";
import { collectDailySource } from "@/lib/feeds/collect";
import { resolveFeedSources } from "@/lib/feeds/sources";
import { prisma } from "@/lib/prisma";
import { generateArticleDraft } from "@/lib/writers/provider";

export async function writeDailyArticleFromFeeds(): Promise<ArticleDraft> {
  const result = await collectDailySource({
    feedSources: resolveFeedSources(),
    now: new Date(),
    loadUsedUrls: async (urls) => {
      const used = await prisma.articleSource.findMany({
        where: { url: { in: urls } },
        select: { url: true },
      });
      return new Set(used.map((entry) => entry.url));
    },
  });

  const skippedSummary = result.skipped
    .map((entry) => `${entry.item.url} (${entry.reason})`)
    .join(", ");
  console.info(
    `Daily source selection: ${result.selectionReason}. Skipped: ${skippedSummary || "none"}`,
  );

  return generateArticleDraft({
    topic: result.topic,
    source: {
      title: result.item.title,
      url: result.item.url,
      feedName: result.item.feedName,
      publishedAt: result.item.publishedAt.toISOString(),
      text: result.text,
    },
  });
}
