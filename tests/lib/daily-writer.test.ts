import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ArticleDraft } from "@/lib/blog/article";
import { writeDailyArticleFromFeeds } from "@/lib/blog/daily-writer";
import type { CollectedDailySource } from "@/lib/feeds/collect";
import type { FeedItem } from "@/lib/feeds/parse";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    collectDailySource: vi.fn(),
    generateArticleDraft: vi.fn(),
    selectRelevantCandidates: vi.fn(),
    resolveFeedSources: vi.fn(),
    articleSourceFindMany: vi.fn(),
  },
}));

vi.mock("@/lib/feeds/collect", () => ({
  collectDailySource: mocks.collectDailySource,
}));
vi.mock("@/lib/feeds/sources", () => ({
  resolveFeedSources: mocks.resolveFeedSources,
}));
vi.mock("@/lib/writers/provider", () => ({
  generateArticleDraft: mocks.generateArticleDraft,
  selectRelevantCandidates: mocks.selectRelevantCandidates,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    articleSource: { findMany: mocks.articleSourceFindMany },
  },
}));

const feedSources = [
  { name: "Example Feed", url: "https://example.com/feed.xml" },
];
const item: FeedItem = {
  title: "Runtime update",
  url: "https://example.com/runtime-update",
  summary: "Feed summary only.",
  publishedAt: new Date("2026-12-24T10:00:00.000Z"),
  feedName: "Example Feed",
};

const draft: ArticleDraft = {
  title: "Runtime update helps developers",
  summary: "A practical runtime release for developers.",
  content: "The release reduces startup work for production services. [1]",
  sources: [{ title: item.title, url: item.url }],
};

describe("writeDailyArticleFromFeeds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resolveFeedSources.mockReturnValue(feedSources);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns skipped with the gate reason, logs skipped candidates, and does not write", async () => {
    const reason = "No recent item fits the developer beat.";
    const source: CollectedDailySource = {
      status: "skipped",
      reason,
      gateReason: reason,
      gateChoices: [],
      attempts: [],
      candidates: [item],
      skipped: [{ item, reason: "not_selected_by_gate" }],
    };
    mocks.collectDailySource.mockResolvedValue(source);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await expect(writeDailyArticleFromFeeds()).resolves.toEqual({
      status: "skipped",
      reason,
    });

    expect(mocks.collectDailySource).toHaveBeenCalledWith({
      feedSources,
      now: expect.any(Date),
      selectRelevantCandidates: mocks.selectRelevantCandidates,
      loadUsedUrls: expect.any(Function),
    });
    expect(mocks.generateArticleDraft).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(`Gate reason: ${reason}`),
    );
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(`${item.url} (not_selected_by_gate)`),
    );
  });

  it("reads used URLs from article_sources and passes only extracted text to the writer", async () => {
    const source: CollectedDailySource = {
      status: "selected",
      item,
      topic: `${item.title} — ${item.feedName}`,
      text: "Extracted article body with enough detail for the writer.",
      selectionReason:
        "Selected gate choice 1 of 1 from Example Feed; gate reason: Relevant to developers.",
      gateReason: "Relevant to developers.",
      gateChoices: [item],
      attempts: [
        {
          item: { ...item, url: "https://example.com/short" },
          status: "failed",
          reason: "too_short",
        },
        { item, status: "ok", text: "Extracted article body.", length: 23 },
      ],
      candidates: [item],
      skipped: [
        {
          item: { ...item, url: "https://example.com/short" },
          reason: "too_short",
        },
        {
          item: { ...item, url: "https://example.com/general" },
          reason: "not_selected_by_gate",
        },
      ],
    };
    mocks.collectDailySource.mockResolvedValue(source);
    mocks.generateArticleDraft.mockResolvedValue(draft);
    mocks.articleSourceFindMany.mockResolvedValue([
      { url: "https://example.com/used" },
    ]);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await expect(writeDailyArticleFromFeeds()).resolves.toEqual({
      status: "written",
      draft,
    });

    const collectOptions = mocks.collectDailySource.mock.calls[0]![0] as {
      loadUsedUrls: (urls: string[]) => Promise<ReadonlySet<string>>;
    };
    await expect(
      collectOptions.loadUsedUrls(["https://example.com/used"]),
    ).resolves.toEqual(new Set(["https://example.com/used"]));
    expect(mocks.articleSourceFindMany).toHaveBeenCalledWith({
      where: { url: { in: ["https://example.com/used"] } },
      select: { url: true },
    });

    expect(mocks.generateArticleDraft).toHaveBeenCalledWith({
      topic: source.topic,
      source: {
        title: item.title,
        url: item.url,
        feedName: item.feedName,
        publishedAt: item.publishedAt.toISOString(),
        text: source.text,
      },
    });
    expect(JSON.stringify(mocks.generateArticleDraft.mock.calls)).not.toContain(
      item.summary,
    );
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(
        "Gate choices: 1. https://example.com/runtime-update",
      ),
    );
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(
        "Extraction failures: https://example.com/short (too_short)",
      ),
    );
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(
        "https://example.com/general (not_selected_by_gate)",
      ),
    );
  });
});
