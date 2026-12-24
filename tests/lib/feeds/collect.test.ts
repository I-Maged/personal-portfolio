import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { collectDailySource, fetchFeedItems } from "@/lib/feeds/collect";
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
  it("skips used URLs, falls back after too-short extraction, and derives the topic from title and feed", async () => {
    const fetcher = collectionFetcher();
    let queriedUrls: string[] = [];

    const result = await collectDailySource({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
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
    expect(result.item).toMatchObject({
      title: "Updated fallback",
      url: "https://atom.example/fallback",
      feedName: "Atom Feed",
    });
    expect(result.topic).toBe("Updated fallback — Atom Feed");
    expect(result.text).toContain("reports memory allocation hotspots");
    expect(result.text).not.toContain("Content fallback summary.");
    expect(result.selectionReason).toContain(
      "newest unused item with readable article text",
    );
    expect(result.selectionReason).toContain("candidate 3 of 3");
    expect(result.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          item: expect.objectContaining({
            url: "https://atom.example/posts/atom-story",
          }),
          reason: "already_used",
        }),
        expect.objectContaining({
          item: expect.objectContaining({
            url: "https://rss.example/runtime-update?utm_source=feed",
          }),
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

  it("fails clearly when all feeds are broken without returning a summary-only source", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("fail", { status: 500 }));

    await expect(
      collectDailySource({
        feedSources: feeds,
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher,
      }),
    ).rejects.toThrow(/no feed items could be loaded/i);
  });

  it("fails after every candidate fails or yields too little readable text", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = requestUrl(input);
      if (url === "https://rss.example/feed.xml") {
        return xmlResponse(rssXml);
      }
      if (url === "https://rss.example/runtime-update?utm_source=feed") {
        return htmlResponse(articleShort);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    await expect(
      collectDailySource({
        feedSources: [feeds[0]!],
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher,
      }),
    ).rejects.toThrow(/could not extract readable article text/i);
  });
});
