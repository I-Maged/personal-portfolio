import { describe, expect, it } from "vitest";
import { DEFAULT_FEED_SOURCES, resolveFeedSources } from "@/lib/feeds/sources";

describe("feed sources", () => {
  it("ships five developer-focused editable defaults and no general Hacker News feed", () => {
    expect(DEFAULT_FEED_SOURCES.map((source) => source.name)).toEqual([
      "GitHub Blog",
      "InfoQ",
      "The New Stack",
      "Cloudflare Blog",
      "Simon Willison",
    ]);
    expect(DEFAULT_FEED_SOURCES.map((source) => source.url)).toEqual([
      "https://github.blog/feed/",
      "https://feed.infoq.com/",
      "https://thenewstack.io/feed/",
      "https://blog.cloudflare.com/rss/",
      "https://simonwillison.net/atom/everything/",
    ]);
    expect(
      DEFAULT_FEED_SOURCES.some((source) => source.url.includes("ycombinator")),
    ).toBe(false);
  });

  it("uses the constant list when FEED_SOURCES is blank", () => {
    expect(resolveFeedSources(undefined)).toEqual(DEFAULT_FEED_SOURCES);
    expect(resolveFeedSources("   ")).toEqual(DEFAULT_FEED_SOURCES);
  });

  it("parses a comma-separated FEED_SOURCES override and names feeds by hostname", () => {
    expect(
      resolveFeedSources(
        " https://one.example/feed , https://two.example/rss.xml ",
      ),
    ).toEqual([
      { name: "one.example", url: "https://one.example/feed" },
      { name: "two.example", url: "https://two.example/rss.xml" },
    ]);
  });

  it("rejects an override without any valid http(s) feed URLs", () => {
    expect(() =>
      resolveFeedSources("not-a-url, ftp://example.com/feed"),
    ).toThrow("FEED_SOURCES must contain at least one valid http(s) feed URL");
  });
});
