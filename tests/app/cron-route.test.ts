import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { GET, maxDuration } from "@/app/api/cron/generate/route";

const mocks = vi.hoisted(() => ({ runDailyArticle: vi.fn() }));
vi.mock("@/lib/blog/generation", () => ({
  runDailyArticle: mocks.runDailyArticle,
}));

function request(authorization: string | null) {
  const headers = new Headers();
  if (authorization) {
    headers.set("authorization", authorization);
  }
  return { headers } as NextRequest;
}

describe("GET /api/cron/generate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "scheduled-secret";
    mocks.runDailyArticle.mockResolvedValue({ status: "skipped" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows a two-minute generation window", () => {
    expect(maxDuration).toBe(120);
  });

  it("rejects requests without the bearer secret", async () => {
    for (const authorization of [null, "Bearer wrong", "scheduled-secret"]) {
      const response = await GET(request(authorization));

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
    }
    expect(mocks.runDailyArticle).not.toHaveBeenCalled();
  });

  it("rejects every request when no cron secret is configured", async () => {
    delete process.env.CRON_SECRET;

    const response = await GET(request("Bearer scheduled-secret"));

    expect(response.status).toBe(401);
    expect(mocks.runDailyArticle).not.toHaveBeenCalled();
  });

  it("returns the generation result for an authorized request", async () => {
    mocks.runDailyArticle.mockResolvedValue({
      status: "completed",
      article: { id: "article-1", slug: "one", title: "One" },
    });

    const response = await GET(request("Bearer scheduled-secret"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "completed",
      article: { id: "article-1", slug: "one", title: "One" },
    });
    expect(mocks.runDailyArticle).toHaveBeenCalledOnce();
  });

  it("returns a server error when generation fails", async () => {
    const error = new Error("provider down");
    mocks.runDailyArticle.mockRejectedValue(error);
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await GET(request("Bearer scheduled-secret"));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Daily article generation failed",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Daily blog article generation failed",
      error,
    );
  });
});
