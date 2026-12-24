import { describe, expect, it } from "vitest";
import type { FeedItem } from "@/lib/feeds/parse";
import { selectRecentCandidates } from "@/lib/feeds/select";

const now = new Date("2026-12-24T12:00:00.000Z");

function item(overrides: Partial<FeedItem> & { title: string }): FeedItem {
  return {
    url: `https://example.com/${overrides.title.toLowerCase().replaceAll(" ", "-")}`,
    summary: "Feed summary.",
    publishedAt: new Date("2026-12-24T10:00:00.000Z"),
    feedName: "Example Feed",
    ...overrides,
  };
}

describe("selectRecentCandidates", () => {
  it("keeps only the last 48 hours, drops used URLs, and ranks newest first", () => {
    const newest = item({
      title: "Newest unused",
      publishedAt: new Date("2026-12-24T11:30:00.000Z"),
    });
    const boundary = item({
      title: "Exactly 48 hours old",
      publishedAt: new Date("2026-12-22T12:00:00.000Z"),
    });
    const old = item({
      title: "Too old",
      publishedAt: new Date("2026-12-22T11:59:59.999Z"),
    });
    const future = item({
      title: "Future",
      publishedAt: new Date("2026-12-24T12:00:00.001Z"),
    });
    const used = item({
      title: "Already used",
      publishedAt: new Date("2026-12-24T11:45:00.000Z"),
    });

    const result = selectRecentCandidates(
      [old, newest, boundary, future, used],
      new Set([used.url]),
      now,
    );

    expect(result.candidates.map((candidate) => candidate.title)).toEqual([
      "Newest unused",
      "Exactly 48 hours old",
    ]);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ item: old, reason: "too_old" }),
        expect.objectContaining({ item: future, reason: "future" }),
        expect.objectContaining({ item: used, reason: "already_used" }),
      ]),
    );
  });

  it("deduplicates repeated URLs before ranking and keeps the newest copy", () => {
    const older = item({
      title: "Older duplicate",
      url: "https://example.com/story",
      publishedAt: new Date("2026-12-24T08:00:00.000Z"),
      feedName: "First Feed",
    });
    const newer = item({
      title: "Newer duplicate",
      url: "https://example.com/story",
      publishedAt: new Date("2026-12-24T10:00:00.000Z"),
      feedName: "Second Feed",
    });

    const result = selectRecentCandidates([older, newer], new Set(), now);

    expect(result.candidates).toEqual([newer]);
  });
});
