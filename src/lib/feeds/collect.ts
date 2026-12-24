import {
  extractReadableText,
  SourceExtractionError,
  type ExtractionFailureReason,
} from "@/lib/feeds/extract";
import { parseFeed, type FeedItem } from "@/lib/feeds/parse";
import {
  GATE_CANDIDATE_LIMIT,
  GATE_CHOICE_LIMIT,
  type RelevanceSelector,
} from "@/lib/feeds/relevance";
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

export type CollectionSkipReason =
  | SkippedItem["reason"]
  | ExtractionFailureReason
  | "extraction_failed"
  | "outside_top_15"
  | "not_selected_by_gate";

export type CollectionSkip = {
  item: FeedItem;
  reason: CollectionSkipReason;
};

export type ExtractionAttempt =
  | {
      item: FeedItem;
      status: "ok";
      text: string;
      length: number;
    }
  | {
      item: FeedItem;
      status: "failed";
      reason: CollectionSkipReason;
    };

export type ExtractionResult = {
  selected: { item: FeedItem; text: string } | null;
  attempts: ExtractionAttempt[];
};

export type SelectedSource = {
  status: "selected";
  item: FeedItem;
  topic: string;
  text: string;
  selectionReason: string;
  gateReason: string;
  gateChoices: FeedItem[];
  attempts: ExtractionAttempt[];
  candidates: FeedItem[];
  skipped: CollectionSkip[];
};

export type SkippedSource = {
  status: "skipped";
  reason: string;
  gateReason: string;
  gateChoices: FeedItem[];
  attempts: ExtractionAttempt[];
  candidates: FeedItem[];
  skipped: CollectionSkip[];
};

export type CollectedDailySource = SelectedSource | SkippedSource;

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

type LoadRecentCandidatesOptions = {
  feedSources: FeedSource[];
  now: Date;
  fetcher?: typeof fetch;
  loadUsedUrls?: LoadUsedUrls;
};

export type RecentCandidates = {
  candidates: FeedItem[];
  rankedRecent: FeedItem[];
  skipped: SkippedItem[];
  failures: FeedFailure[];
};

async function emptyUsedUrls(): Promise<ReadonlySet<string>> {
  return new Set<string>();
}

export async function loadRecentCandidates(
  options: LoadRecentCandidatesOptions,
): Promise<RecentCandidates> {
  const fetcher = options.fetcher ?? fetch;
  const { items, failures } = await fetchFeedItems(options.feedSources, {
    fetcher,
  });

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

  return {
    candidates: selection.candidates,
    rankedRecent: selection.rankedRecent,
    skipped: selection.skipped,
    failures,
  };
}

export async function tryExtractChoices(
  choices: FeedItem[],
  options: { fetcher?: typeof fetch } = {},
): Promise<ExtractionResult> {
  const fetcher = options.fetcher ?? fetch;
  const attempts: ExtractionAttempt[] = [];

  for (const item of choices.slice(0, GATE_CHOICE_LIMIT)) {
    try {
      const text = await extractReadableText(item.url, { fetcher });
      attempts.push({ item, status: "ok", text, length: text.length });
      return { selected: { item, text }, attempts };
    } catch (error) {
      const reason =
        error instanceof SourceExtractionError
          ? error.reason
          : "extraction_failed";
      attempts.push({ item, status: "failed", reason });
    }
  }

  return { selected: null, attempts };
}

type CollectDailySourceOptions = {
  feedSources: FeedSource[];
  now: Date;
  fetcher?: typeof fetch;
  loadUsedUrls?: LoadUsedUrls;
  selectRelevantCandidates: RelevanceSelector;
};

function gateSkippedCandidates(
  candidates: FeedItem[],
  gateChoices: FeedItem[],
): CollectionSkip[] {
  const topWindow = new Set(
    candidates.slice(0, GATE_CANDIDATE_LIMIT).map((item) => item.url),
  );
  const chosen = new Set(gateChoices.map((item) => item.url));
  const skipped: CollectionSkip[] = [];

  for (const item of candidates) {
    if (!topWindow.has(item.url)) {
      skipped.push({ item, reason: "outside_top_15" });
    } else if (!chosen.has(item.url)) {
      skipped.push({ item, reason: "not_selected_by_gate" });
    }
  }

  return skipped;
}

export async function collectDailySource(
  options: CollectDailySourceOptions,
): Promise<CollectedDailySource> {
  const fetcher = options.fetcher ?? fetch;
  const recent = await loadRecentCandidates({
    feedSources: options.feedSources,
    now: options.now,
    fetcher,
    loadUsedUrls: options.loadUsedUrls,
  });

  if (recent.candidates.length === 0) {
    throw new Error("No unused feed items were published in the last 48 hours");
  }

  const gate = await options.selectRelevantCandidates(recent.candidates);
  const skipped: CollectionSkip[] = [
    ...recent.skipped,
    ...gateSkippedCandidates(recent.candidates, gate.choices),
  ];

  if (gate.choices.length === 0) {
    return {
      status: "skipped",
      reason: gate.reason,
      gateReason: gate.reason,
      gateChoices: [],
      attempts: [],
      candidates: recent.candidates,
      skipped,
    };
  }

  const extraction = await tryExtractChoices(gate.choices, { fetcher });

  for (const attempt of extraction.attempts) {
    if (attempt.status === "failed") {
      skipped.push({ item: attempt.item, reason: attempt.reason });
    }
  }

  if (!extraction.selected) {
    const failures = extraction.attempts
      .map((attempt) =>
        attempt.status === "failed"
          ? `${attempt.item.url} (${attempt.reason})`
          : attempt.item.url,
      )
      .join(", ");
    throw new Error(
      `Could not extract readable article text from any gate choice: ${failures}; gate reason: ${gate.reason}`,
    );
  }

  const { item, text } = extraction.selected;
  const choiceRank =
    gate.choices.findIndex((choice) => choice.url === item.url) + 1;

  return {
    status: "selected",
    item,
    topic: `${item.title} \u2014 ${item.feedName}`,
    text,
    selectionReason: `Selected gate choice ${choiceRank} of ${gate.choices.length} from ${item.feedName} (${item.url}); gate reason: ${gate.reason}`,
    gateReason: gate.reason,
    gateChoices: gate.choices,
    attempts: extraction.attempts,
    candidates: recent.candidates,
    skipped,
  };
}
