import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALL_EXTRACTION_FAILED_RESULT,
  NO_UNUSED_CANDIDATES_RESULT,
  runFeedsPreview,
} from "@/lib/feeds/preview";
import type { ArticleDraft } from "@/lib/blog/article";
import type { FeedItem } from "@/lib/feeds/parse";
import type { FeedSource } from "@/lib/feeds/sources";
import type { WriterInput } from "@/lib/writers/types";

const draft: ArticleDraft = {
  title: "Runtime update helps developers ship",
  summary: "A practical runtime release for developers.",
  content:
    "The release reduces startup work for production services. [1]\n\nThe practical consequence is faster cold starts for teams building on the runtime.",
  sources: [
    {
      title: "Updated fallback",
      url: "https://atom.example/fallback",
    },
  ],
};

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
const rssUrl = "https://rss.example/runtime-update?utm_source=feed";
const atomUrl = "https://atom.example/posts/atom-story";
const fallbackUrl = "https://atom.example/fallback";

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

function previewFetcher() {
  return vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const url = requestUrl(input);
    if (url === feeds[0]!.url) {
      return xmlResponse(rssXml);
    }
    if (url === feeds[1]!.url) {
      return xmlResponse(atomXml, "application/atom+xml; charset=utf-8");
    }
    if (url === rssUrl) {
      return htmlResponse(articleShort);
    }
    if (url === fallbackUrl) {
      return htmlResponse(articleBackup);
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
}

function candidateByUrl(candidates: FeedItem[], url: string): FeedItem {
  const candidate = candidates.find((item) => item.url === url);
  if (!candidate) {
    throw new Error(`Missing candidate ${url}`);
  }
  return candidate;
}

describe("runFeedsPreview", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints gate output, extraction fallback, and the selected text length with exit 0", async () => {
    const lines: string[] = [];
    const fetcher = previewFetcher();
    const generateDraft = vi.fn();

    const exitCode = await runFeedsPreview({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      selectRelevantCandidates: async (candidates) => ({
        choices: [
          candidateByUrl(candidates, rssUrl),
          candidateByUrl(candidates, fallbackUrl),
        ],
        reason: "Runtime tooling update helps developers ship software.",
      }),
      generateDraft,
      log: (line) => lines.push(line),
    });

    const output = lines.join("\n");
    const selected = output.match(
      /Result: selected Updated fallback \(https:\/\/atom\.example\/fallback\), (\d+) chars/,
    );

    expect(exitCode).toBe(0);
    expect(generateDraft).not.toHaveBeenCalled();
    expect(lines[0]).toBe("Candidates: 3");
    expect(output).toContain(
      "Gate reason: Runtime tooling update helps developers ship software.",
    );
    expect(output).toContain(
      `1. Runtime <update> ships — RSS Feed (${rssUrl})`,
    );
    expect(output).toContain(
      `2. Updated fallback — Atom Feed (${fallbackUrl})`,
    );
    expect(output).toContain(`${rssUrl} — failed (too_short)`);
    expect(selected?.[1]).toBeDefined();
    expect(Number(selected![1])).toBeGreaterThanOrEqual(500);
    expect(output).toContain(`${fallbackUrl} — ok (${selected![1]} chars)`);
  });

  it("prints the skip reason and exits 0 without fetching articles or writing a draft when the gate chooses none", async () => {
    const lines: string[] = [];
    const fetcher = previewFetcher();
    const generateDraft = vi.fn();

    const exitCode = await runFeedsPreview({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      includeDraft: true,
      generateDraft,
      selectRelevantCandidates: async () => ({
        choices: [],
        reason: "Only general news today.",
      }),
      log: (line) => lines.push(line),
    });

    const output = lines.join("\n");
    expect(exitCode).toBe(0);
    expect(generateDraft).not.toHaveBeenCalled();
    expect(output).toContain("Gate reason: Only general news today.");
    expect(output).toContain("Gate choices:\n  none");
    expect(output).toContain("Result: skipped — Only general news today.");

    const articleRequests = fetcher.mock.calls
      .map(([input]) => requestUrl(input))
      .filter((url) => url !== feeds[0]!.url && url !== feeds[1]!.url);
    expect(articleRequests).toEqual([]);
  });

  it("prints the all-extraction-failed result and each failure reason with exit 1", async () => {
    const lines: string[] = [];
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = requestUrl(input);
      if (url === feeds[0]!.url) {
        return xmlResponse(rssXml);
      }
      if (url === feeds[1]!.url) {
        return xmlResponse(atomXml, "application/atom+xml; charset=utf-8");
      }
      if (url === rssUrl) {
        return htmlResponse(articleShort);
      }
      if (url === atomUrl) {
        return new Response("missing", { status: 404 });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    const generator = vi.fn(async () => draft);
    const exitCode = await runFeedsPreview({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      includeDraft: true,
      generateDraft: generator,
      selectRelevantCandidates: async (candidates) => ({
        choices: [
          candidateByUrl(candidates, rssUrl),
          candidateByUrl(candidates, atomUrl),
        ],
        reason: "Both stories fit the developer beat.",
      }),
      log: (line) => lines.push(line),
    });

    const output = lines.join("\n");
    expect(exitCode).toBe(1);
    expect(generator).not.toHaveBeenCalled();
    expect(output).toContain(ALL_EXTRACTION_FAILED_RESULT);
    expect(output).toContain(`${rssUrl}: too_short`);
    expect(output).toContain(`${atomUrl}: http_error`);
  });

  it("exits 1 when there are no unused recent candidates and skips the gate", async () => {
    const lines: string[] = [];
    const fetcher = previewFetcher();
    const selectRelevantCandidates = vi.fn();

    const exitCode = await runFeedsPreview({
      feedSources: feeds,
      now: new Date("2027-01-01T00:00:00.000Z"),
      fetcher,
      selectRelevantCandidates,
      log: (line) => lines.push(line),
    });

    expect(exitCode).toBe(1);
    expect(lines).toEqual(["Candidates: 0", NO_UNUSED_CANDIDATES_RESULT]);
    expect(selectRelevantCandidates).not.toHaveBeenCalled();
  });

  it("generates and prints a draft with the same writer input when draft mode is enabled", async () => {
    const lines: string[] = [];
    const fetcher = previewFetcher();
    const generateDraft = vi.fn(async (input: WriterInput) => {
      expect(input).toEqual({
        topic: "Updated fallback — Atom Feed",
        source: {
          title: "Updated fallback",
          url: fallbackUrl,
          feedName: "Atom Feed",
          publishedAt: new Date("2026-12-23T14:00:00.000Z").toISOString(),
          text: expect.stringContaining("reports memory allocation hotspots"),
        },
      });
      expect(JSON.stringify(input)).not.toContain("Content fallback summary.");
      return draft;
    });

    const exitCode = await runFeedsPreview({
      feedSources: feeds,
      now: new Date("2026-12-24T12:00:00.000Z"),
      fetcher,
      includeDraft: true,
      generateDraft,
      selectRelevantCandidates: async (candidates) => ({
        choices: [
          candidateByUrl(candidates, rssUrl),
          candidateByUrl(candidates, fallbackUrl),
        ],
        reason: "Runtime tooling update helps developers ship software.",
      }),
      log: (line) => lines.push(line),
    });

    const output = lines.join("\n");
    expect(exitCode).toBe(0);
    expect(generateDraft).toHaveBeenCalledOnce();
    expect(output).toContain(`Title: ${draft.title}`);
    expect(output).toContain(`Summary: ${draft.summary}`);
    expect(output).toContain(`Content:\n${draft.content}`);
  });

  it("propagates writer failures in draft mode", async () => {
    const lines: string[] = [];
    const failure = new Error("Writer provider unavailable");
    const generateDraft = vi.fn().mockRejectedValue(failure);

    await expect(
      runFeedsPreview({
        feedSources: feeds,
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher: previewFetcher(),
        includeDraft: true,
        generateDraft,
        selectRelevantCandidates: async (candidates) => ({
          choices: [candidateByUrl(candidates, fallbackUrl)],
          reason: "Runtime tooling update helps developers ship software.",
        }),
        log: (line) => lines.push(line),
      }),
    ).rejects.toBe(failure);
    expect(generateDraft).toHaveBeenCalledOnce();
  });

  it("rejects draft mode without a draft generator after extraction", async () => {
    const lines: string[] = [];

    await expect(
      runFeedsPreview({
        feedSources: feeds,
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher: previewFetcher(),
        includeDraft: true,
        selectRelevantCandidates: async (candidates) => ({
          choices: [candidateByUrl(candidates, fallbackUrl)],
          reason: "Runtime tooling update helps developers ship software.",
        }),
        log: (line) => lines.push(line),
      }),
    ).rejects.toThrow(
      "A draft generator is required when draft mode is enabled",
    );
  });

  it("rejects when no feed items can be loaded", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const selectRelevantCandidates = vi.fn();

    await expect(
      runFeedsPreview({
        feedSources: feeds,
        now: new Date("2026-12-24T12:00:00.000Z"),
        fetcher: vi
          .fn()
          .mockResolvedValue(new Response("fail", { status: 500 })),
        selectRelevantCandidates,
        log: vi.fn(),
      }),
    ).rejects.toThrow(/no feed items could be loaded/i);
    expect(selectRelevantCandidates).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });
});
