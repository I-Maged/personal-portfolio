import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  MAX_EXTRACTED_TEXT_LENGTH,
  SourceExtractionError,
  extractReadableText,
} from "@/lib/feeds/extract";

const articleShort = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/article-short.html"),
  "utf8",
);
const articleLong = readFileSync(
  resolve(process.cwd(), "tests/fixtures/feeds/article-long.html"),
  "utf8",
);

function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

describe("extractReadableText", () => {
  it("extracts the readable article body without scripts, navigation, or sidebars", async () => {
    const fetcher = vi.fn().mockResolvedValue(htmlResponse(articleLong));

    const text = await extractReadableText("https://example.com/article", {
      fetcher,
    });

    expect(text).toContain("The runtime team released an update");
    expect(text).toContain("Migration requires enabling the new loader flag");
    expect(text).not.toContain("window.__tracking");
    expect(text).not.toContain("About");
    expect(text).not.toContain("This sidebar is not part of the article body");
    expect(fetcher.mock.calls[0]![1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects pages with too little readable text", async () => {
    const fetcher = vi.fn().mockResolvedValue(htmlResponse(articleShort));

    await expect(
      extractReadableText("https://example.com/short", { fetcher }),
    ).rejects.toMatchObject({
      name: "SourceExtractionError",
      reason: "too_short",
    });
    await expect(
      extractReadableText("https://example.com/short", { fetcher }),
    ).rejects.toBeInstanceOf(SourceExtractionError);
  });

  it("caps extracted text at 12,000 characters", async () => {
    const paragraph = `<p>${"runtime optimization details ".repeat(120)}</p>`;
    const html = `<html><head><title>Long</title></head><body><article><h1>Long article</h1>${paragraph.repeat(4)}</article></body></html>`;
    const fetcher = vi.fn().mockResolvedValue(htmlResponse(html));

    const text = await extractReadableText("https://example.com/long", {
      fetcher,
    });

    expect(text.length).toBeLessThanOrEqual(MAX_EXTRACTED_TEXT_LENGTH);
    expect(text.length).toBeGreaterThan(500);
  });

  it("rejects non-HTML and unsuccessful responses", async () => {
    const nonHtml = vi.fn().mockResolvedValue(
      new Response("plain text", {
        headers: { "content-type": "text/plain" },
      }),
    );
    await expect(
      extractReadableText("https://example.com/plain", { fetcher: nonHtml }),
    ).rejects.toMatchObject({ reason: "not_html" });

    const failed = vi
      .fn()
      .mockResolvedValue(new Response("missing", { status: 404 }));
    await expect(
      extractReadableText("https://example.com/missing", { fetcher: failed }),
    ).rejects.toMatchObject({ reason: "http_error" });
  });
});
