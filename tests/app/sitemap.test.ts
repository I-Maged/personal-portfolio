import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    sitemapEntries: vi.fn(),
  },
}));

vi.mock("@/lib/blog/data", () => ({
  listPublishedArticleSitemapEntries: mocks.sitemapEntries,
}));

import sitemap from "@/app/sitemap";

describe("sitemap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://portfolio.example");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    mocks.sitemapEntries.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lists the static pages and every published article from the site URL", async () => {
    const publishedAt = new Date("2026-12-25T10:00:00.000Z");
    mocks.sitemapEntries.mockResolvedValue([
      { slug: "first-article", publishedAt },
      {
        slug: "second-article",
        publishedAt: new Date("2026-12-24T10:00:00.000Z"),
      },
    ]);

    await expect(sitemap()).resolves.toEqual([
      { url: "https://portfolio.example/" },
      { url: "https://portfolio.example/projects" },
      { url: "https://portfolio.example/blog" },
      { url: "https://portfolio.example/contact" },
      {
        url: "https://portfolio.example/blog/first-article",
        lastModified: publishedAt,
      },
      {
        url: "https://portfolio.example/blog/second-article",
        lastModified: new Date("2026-12-24T10:00:00.000Z"),
      },
    ]);
    expect(mocks.sitemapEntries).toHaveBeenCalledOnce();
  });

  it("only includes the static pages when there are no published articles", async () => {
    await expect(sitemap()).resolves.toEqual([
      { url: "https://portfolio.example/" },
      { url: "https://portfolio.example/projects" },
      { url: "https://portfolio.example/blog" },
      { url: "https://portfolio.example/contact" },
    ]);
  });
});
