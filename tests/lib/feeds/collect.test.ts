import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { collectDailySource, fetchFeedItems } from "@/lib/feeds/collect";
import type { FeedItem } from "@/lib/feeds/parse";
import type { FeedSource } from "@/lib/feeds/sources";

const rssXml = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/rss.xml"),
  "utf8",
);
const atomXml = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/atom.xml"),
  "utf8",
);
const articleShort = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/article-short.html"),
  "utf8",
);
const articleBackup = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/article-backup.html"),
  "utf8",
);

const feeds: FeedSource[] = [
  { name: "RSS Feed", url: "https://rss.example/feed.xml" },
  { name: "Atom Feed", url: "https://atom.example/feed.xml" },
];

const rssItem: FeedItem = {
  title: "Runtime <update> ships",
  url: "https://rss.example/runtime-update?utm_source=feed",
  summary: "A short summary only.",
  publishedAt: new Date("2026-12-23T18:00:00.000Z"),
  feedName: "RSS Feed",
};

const atomStory: FeedItem = {
  title: "Atom story",
  url: "https://atom.example/posts/atom-story",
  summary: "Atom summary.",
  publishedAt: new Date("2026-12-24T06:30:00.000Z"),
  feedName: "Atom Feed",
};

const atomFallback: FeedItem = {
  title: "Updated fallback",
  url: "https://atom.example/fallback",
  summary: "Content fallback summary.",
  publishedAt: new Date("2026-12-23T14:00:00.000Z"),
  feedName: "Atom Feed",
};

function xmlResponse(
  xml: string,
  contentType = "application/rss+xml",
): Response {
  return new Response(xml, {
    status: 200,
    headers: { "content-type": contentType },
  });
}

function htmlResponse(html: string): Response {
  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

function collectionFetcher() {
  return vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const url = requestUrl(input);

    if (url === "https://rss.example/feed.xml") {
      return xmlResponse(rssXml);
    }
    if (url === "https://atom.example/feed.xml") {
      return xmlResponse(atomXml, "application/atom+xml; charset=utf-8");
    }
    if (url === "https://rss.example/runtime-update?utm_source=feed") {
      return htmlResponse(articleShort);
    }
    if (url === "https://atom.example/fallback") {
      return htmlResponse(articleBackup);
    }

    throw new Error(`Unexpected fetch: ${url}`);
  });
}

describe("fetchFeedItems", () => {
  it("keeps items from working feeds when another feed is broken", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = requestUrl(input);
      if (url === "https://broken.example/feed") {
        return new Response("upstream unavailable", { status: 503 });
      }
      if (url === "https://rss.example/feed.xml") {
        return xmlResponse(rssXml);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    const result = await fetchFeedItems(
      [{ name: "Broken Feed", url: "https://broken.example/feed" }, feeds[0]!],
      { fetcher },
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      title: "Runtime <update> ships",
      feedName: "RSS Feed",
    });
    expect(result.failures).toEqual([
      expect.objectContaining({
        feedName: "Broken Feed",
        url: "https://broken.example/feed",
      }),
    ]);
  });
});

describe("collectDailySource", () => {
  it("skips used URLs, tries gate choices in order, and falls back after too-short extraction", async () => {
    const fetcher = collectionFetcher();
    let queriedUrls: string[] = [];
    let gatedItems: FeedItem[] = [];

    const result = await collectDailySource({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      selectRelevantCandidates: async (candidates) => {
        gatedItems = candidates;
        return {
          choices: [rssItem, atomFallback],
          reason: "Runtime release is practical developer tooling news.",
        };
      },
      loadUsedUrls: async (urls) => {
        queriedUrls = urls;
        return new Set(["https://atom.example/posts/atom-story"]);
      },
    });

    expect(queriedUrls).toEqual([
      "https://rss.example/runtime-update?utm_source=feed",
      "https://atom.example/posts/atom-story",
      "https://atom.example/fallback",
    ]);
    expect(gatedItems.map((item) => item.url)).toEqual([
      "https://rss.example/runtime-update?utm_source=feed",
      "https://atom.example/fallback",
    ]);
    expect(result.status).toBe("selected");
    if (result.status !== "selected") {
      throw new Error("Expected a selected source");
    }
    expect(result.item).toMatchObject({
      title: "Updated fallback",
      url: "https://atom.example/fallback",
      feedName: "Atom Feed",
    });
    expect(result.topic).toBe("Updated fallback — Atom Feed");
    expect(result.text).toContain("reports memory allocation hotspots");
    expect(result.text).not.toContain("Content fallback summary.");
    expect(result.gateReason).toBe(
      "Runtime release is practical developer tooling news.",
    );
    expect(result.selectionReason).toContain("Selected gate choice 2 of 2");
    expect(result.selectionReason).toContain("gate reason");
    expect(result.attempts).toEqual([
      expect.objectContaining({
        item: expect.objectContaining({ url: rssItem.url }),
        status: "failed",
        reason: "too_short",
      }),
      expect.objectContaining({
        item: expect.objectContaining({ url: atomFallback.url }),
        status: "ok",
      }),
    ]);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          item: expect.objectContaining({ url: atomStory.url }),
          reason: "already_used",
        }),
        expect.objectContaining({
          item: expect.objectContaining({ url: rssItem.url }),
          reason: "too_short",
        }),
      ]),
    );

    const articleRequests = fetcher.mock.calls
      .map(([input]) => requestUrl(input))
      .filter(
        (url) =>
          !url.startsWith("https://rss.example/feed") &&
          !url.startsWith("https://atom.example/feed"),
      );
    expect(articleRequests).toEqual([
      "https://rss.example/runtime-update?utm_source=feed",
      "https://atom.example/fallback",
    ]);
  });

  it("returns skipped with the gate reason and performs no article fetches when the gate chooses none", async () => {
    const fetcher = collectionFetcher();

    const result = await collectDailySource({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      selectRelevantCandidates: async () => ({
        choices: [],
        reason: "No recent item fits the developer beat.",
      }),
    });

    expect(result.status).toBe("skipped");
    if (result.status !== "skipped") {
      throw new Error("Expected a skipped result");
    }
    expect(result.reason).toBe("No recent item fits the developer beat.");
    expect(result.gateChoices).toEqual([]);
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          item: expect.objectContaining({ url: rssItem.url }),
          reason: "not_selected_by_gate",
        }),
      ]),
    );

    const articleRequests = fetcher.mock.calls
      .map(([input]) => requestUrl(input))
      .filter(
        (url) =>
          !url.startsWith("https://rss.example/feed") &&
          !url.startsWith("https://atom.example/feed"),
      );
    expect(articleRequests).toEqual([]);
  });

  it("fails clearly when all feeds are broken without returning a summary-only source", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("fail", { status: 500 }));

    await expect(
      collectDailySource({
        feedSources: feeds,
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher,
        selectRelevantCandidates: vi.fn(),
      }),
    ).rejects.toThrow(/no feed items could be loaded/i);
  });

  it("fails after every gate choice yields too little readable text", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = requestUrl(input);
      if (url === "https://rss.example/feed.xml") {
        return xmlResponse(rssXml);
      }
      if (url === rssItem.url) {
        return htmlResponse(articleShort);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    await expect(
      collectDailySource({
        feedSources: [feeds[0]!],
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher,
        selectRelevantCandidates: async () => ({
          choices: [rssItem],
          reason: "Only candidate in the window.",
        }),
      }),
    ).rejects.toThrow(
      /Could not extract readable article text from any gate choice.*too_short/i,
    );
  });
});
