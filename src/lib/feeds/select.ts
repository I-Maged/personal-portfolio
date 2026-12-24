import type { FeedItem } from "@/lib/feeds/parse";

const RECENCY_WINDOW_MS = 48 * 60 * 60 * 1000;

export type SkippedItem = {
  item: FeedItem;
  reason: "too_old" | "future" | "invalid_date" | "duplicate" | "already_used";
};

export type CandidateSelection = {
  candidates: FeedItem[];
  rankedRecent: FeedItem[];
  skipped: SkippedItem[];
};

function timestamp(item: FeedItem): number {
  return item.publishedAt.getTime();
}

export function isWithinLast48Hours(publishedAt: Date, now: Date): boolean {
  const time = publishedAt.getTime();
  return (
    !Number.isNaN(time) &&
    time <= now.getTime() &&
    now.getTime() - time <= RECENCY_WINDOW_MS
  );
}

export function selectRecentCandidates(
  items: FeedItem[],
  usedUrls: ReadonlySet<string>,
  now: Date,
): CandidateSelection {
  const skipped: SkippedItem[] = [];
  const newestByUrl = new Map<string, FeedItem>();

  for (const item of items) {
    const time = timestamp(item);
    if (Number.isNaN(time)) {
      skipped.push({ item, reason: "invalid_date" });
      continue;
    }

    const existing = newestByUrl.get(item.url);
    if (!existing) {
      newestByUrl.set(item.url, item);
      continue;
    }

    if (timestamp(item) > timestamp(existing)) {
      skipped.push({ item: existing, reason: "duplicate" });
      newestByUrl.set(item.url, item);
    } else {
      skipped.push({ item, reason: "duplicate" });
    }
  }

  const recent: FeedItem[] = [];
  const candidates: FeedItem[] = [];
  const nowTime = now.getTime();
  for (const item of newestByUrl.values()) {
    const time = timestamp(item);

    if (time > nowTime) {
      skipped.push({ item, reason: "future" });
      continue;
    }
    if (nowTime - time > RECENCY_WINDOW_MS) {
      skipped.push({ item, reason: "too_old" });
      continue;
    }

    recent.push(item);
    if (usedUrls.has(item.url)) {
      skipped.push({ item, reason: "already_used" });
      continue;
    }

    candidates.push(item);
  }

  const compareNewestFirst = (left: FeedItem, right: FeedItem) => {
    const byDate = timestamp(right) - timestamp(left);
    if (byDate !== 0) {
      return byDate;
    }
    return (
      left.title.localeCompare(right.title) ||
      left.url.localeCompare(right.url) ||
      left.feedName.localeCompare(right.feedName)
    );
  };

  recent.sort(compareNewestFirst);
  candidates.sort(compareNewestFirst);

  return { candidates, rankedRecent: recent, skipped };
}
