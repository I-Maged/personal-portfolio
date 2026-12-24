import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { POST, maxDuration } from "@/app/api/admin/reembed/route";

const mocks = vi.hoisted(() => ({ reembedAllArticles: vi.fn() }));
vi.mock("@/lib/blog/reembed", () => ({
  reembedAllArticles: mocks.reembedAllArticles,
}));

function request(authorization: string | null) {
  const headers = new Headers();
  if (authorization) {
    headers.set("authorization", authorization);
  }
  return { headers } as NextRequest;
}

describe("POST /api/admin/reembed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "scheduled-secret";
    mocks.reembedAllArticles.mockResolvedValue({
      processed: 2,
      failed: [],
      byStatus: { draft: 1, published: 1, archived: 0 },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows a two-minute re-embedding window", () => {
    expect(maxDuration).toBe(120);
  });

  it("rejects requests without the bearer secret", async () => {
    for (const authorization of [null, "Bearer wrong", "scheduled-secret"]) {
      const response = await POST(request(authorization));

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
    }
    expect(mocks.reembedAllArticles).not.toHaveBeenCalled();
  });

  it("rejects every request when no cron secret is configured", async () => {
    delete process.env.CRON_SECRET;

    const response = await POST(request("Bearer scheduled-secret"));

    expect(response.status).toBe(401);
    expect(mocks.reembedAllArticles).not.toHaveBeenCalled();
  });

  it("returns the re-embedding counts for an authorized request", async () => {
    const response = await POST(request("Bearer scheduled-secret"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      processed: 2,
      failed: [],
      byStatus: { draft: 1, published: 1, archived: 0 },
    });
    expect(mocks.reembedAllArticles).toHaveBeenCalledOnce();
  });

  it("returns a server error when re-embedding fails fatally", async () => {
    const error = new Error("database down");
    mocks.reembedAllArticles.mockRejectedValue(error);
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await POST(request("Bearer scheduled-secret"));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Blog article re-embedding failed",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Blog article re-embedding failed",
      error,
    );
  });
});
