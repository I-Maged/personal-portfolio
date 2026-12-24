import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseFeed } from "@/lib/feeds/parse";

const rssXml = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/rss.xml"),
  "utf8",
);
const atomXml = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/atom.xml"),
  "utf8",
);

describe("parseFeed", () => {
  it("parses RSS items, decodes CDATA, strips summary HTML, and skips unusable items", () => {
    expect(
      parseFeed(rssXml, {
        name: "Example RSS",
        url: "https://rss.example/feed.xml",
      }),
    ).toEqual([
      {
        title: "Runtime <update> ships",
        url: "https://rss.example/runtime-update?utm_source=feed",
        summary: "A short summary only.",
        publishedAt: new Date("2026-12-23T18:00:00.000Z"),
        feedName: "Example RSS",
      },
    ]);
  });

  it("parses Atom entries, resolves relative links, and falls back to updated and content", () => {
    expect(
      parseFeed(atomXml, {
        name: "Atom Feed",
        url: "https://atom.example/feed.xml",
      }),
    ).toEqual([
      {
        title: "Atom story",
        url: "https://atom.example/posts/atom-story",
        summary: "Atom summary.",
        publishedAt: new Date("2026-12-24T06:30:00.000Z"),
        feedName: "Atom Feed",
      },
      {
        title: "Updated fallback",
        url: "https://atom.example/fallback",
        summary: "Content fallback summary.",
        publishedAt: new Date("2026-12-23T14:00:00.000Z"),
        feedName: "Atom Feed",
      },
    ]);
  });

  it("rejects malformed XML", () => {
    expect(() =>
      parseFeed("<rss><channel>", {
        name: "Broken",
        url: "https://broken.example/feed",
      }),
    ).toThrow(/invalid XML/i);
  });
});
