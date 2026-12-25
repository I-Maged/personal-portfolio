import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveSiteUrl } from "@/lib/site";

describe("resolveSiteUrl", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXT_PUBLIC_SITE_URL over the Vercel production URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://portfolio.example");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "portfolio.vercel.app");

    expect(resolveSiteUrl().href).toBe("https://portfolio.example/");
  });

  it("uses the Vercel production URL with https when the public site URL is blank", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "   ");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", " portfolio.vercel.app ");

    expect(resolveSiteUrl().href).toBe("https://portfolio.vercel.app/");
  });

  it("falls back to localhost only when both site URLs are blank", () => {
    expect(resolveSiteUrl().href).toBe("http://localhost:3000/");
  });
});
