import {
  extractReadableText,
  SourceExtractionError,
  type ExtractionFailureReason,
} from "@/lib/feeds/extract";
import { parseFeed, type FeedItem } from "@/lib/feeds/parse";
import { selectRecentCandidates, type SkippedItem } from "@/lib/feeds/select";
import type { FeedSource } from "@/lib/feeds/sources";

const FEED_FETCH_TIMEOUT_MS = 15_000;
const MAX_FEED_RESPONSE_LENGTH = 2_000_000;
const RECENCY_WINDOW_MS = 48 * 60 * 60 * 1000;

export type FeedFailure = {
  feedName: string;
  url: string;
  reason: string;
};

export type FeedFetchResult = {
  items: FeedItem[];
  failures: FeedFailure[];
};

export type CollectionSkip = {
  item: FeedItem;
  reason: SkippedItem["reason"] | ExtractionFailureReason | "extraction_failed";
};

export type CollectedSource = {
  item: FeedItem;
  topic: string;
  text: string;
  selectionReason: string;
  skipped: CollectionSkip[];
};

type FetchFeedItemsOptions = {
  fetcher?: typeof fetch;
};

async function fetchFeed(
  source: FeedSource,
  fetcher: typeof fetch,
): Promise<FeedItem[]> {
  const response = await fetcher(source.url, {
    redirect: "follow",
    headers: {
      Accept:
        "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
      "User-Agent":
        "PortfolioBlogCollector/1.0 (+https://github.com/I-Maged/portfolio)",
    },
    signal: AbortSignal.timeout(FEED_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const xml = await response.text();
  if (xml.length > MAX_FEED_RESPONSE_LENGTH) {
    throw new Error("Feed response is too large");
  }
  return parseFeed(xml, source);
}

export async function fetchFeedItems(
  feedSources: FeedSource[],
  options: FetchFeedItemsOptions = {},
): Promise<FeedFetchResult> {
  const fetcher = options.fetcher ?? fetch;
  const results = await Promise.all(
    feedSources.map(async (source) => {
      try {
        const items = await fetchFeed(source, fetcher);
        return { source, items, failure: null };
      } catch (error) {
        return {
          source,
          items: [] as FeedItem[],
          failure: {
            feedName: source.name,
            url: source.url,
            reason: error instanceof Error ? error.message : "Unknown error",
          },
        };
      }
    }),
  );

  const items: FeedItem[] = [];
  const failures: FeedFailure[] = [];

  for (const result of results) {
    if (result.failure) {
      failures.push(result.failure);
      console.warn(
        `Skipping feed "${result.failure.feedName}" (${result.failure.url}): ${result.failure.reason}`,
      );
      continue;
    }
    items.push(...result.items);
  }

  return { items, failures };
}

type LoadUsedUrls = (urls: string[]) => Promise<ReadonlySet<string>>;

type CollectDailySourceOptions = {
  feedSources: FeedSource[];
  now: Date;
  fetcher?: typeof fetch;
  loadUsedUrls?: LoadUsedUrls;
};

async function emptyUsedUrls(): Promise<ReadonlySet<string>> {
  return new Set<string>();
}

export async function collectDailySource(
  options: CollectDailySourceOptions,
): Promise<CollectedSource> {
  const fetcher = options.fetcher ?? fetch;
  const { items } = await fetchFeedItems(options.feedSources, { fetcher });

  if (items.length === 0) {
    throw new Error(
      "No feed items could be loaded from the configured feed sources",
    );
  }

  const recentUrls: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const time = item.publishedAt.getTime();
    if (
      Number.isNaN(time) ||
      time > options.now.getTime() ||
      options.now.getTime() - time > RECENCY_WINDOW_MS ||
      seen.has(item.url)
    ) {
      continue;
    }
    seen.add(item.url);
    recentUrls.push(item.url);
  }

  const loadUsedUrls = options.loadUsedUrls ?? emptyUsedUrls;
  const usedUrls =
    recentUrls.length > 0 ? await loadUsedUrls(recentUrls) : new Set<string>();
  const selection = selectRecentCandidates(items, usedUrls, options.now);

  if (selection.candidates.length === 0) {
    throw new Error("No unused feed items were published in the last 48 hours");
  }

  const skipped: CollectionSkip[] = [...selection.skipped];

  for (const item of selection.candidates) {
    try {
      const text = await extractReadableText(item.url, { fetcher });
      const rank = selection.rankedRecent.indexOf(item) + 1;
      return {
        item,
        topic: `${item.title} \u2014 ${item.feedName}`,
        text,
        selectionReason: `Selected candidate ${rank} of ${selection.rankedRecent.length}: newest unused item with readable article text from ${item.feedName} (${item.url})`,
        skipped,
      };
    } catch (error) {
      const reason =
        error instanceof SourceExtractionError
          ? error.reason
          : "extraction_failed";
      skipped.push({ item, reason });
    }
  }

  throw new Error(
    "Could not extract readable article text from any recent unused feed item",
  );
}
