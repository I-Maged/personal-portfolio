import { describe, expect, it, vi } from "vitest";
import {
  generateArticleDraft,
  generateEmbedding,
} from "@/lib/openrouter";

const generatedContent = JSON.stringify({
  title: "A useful runtime update",
  summary: "What changed and why developers should care.",
  content: "The update reduces unnecessary startup work. [1]",
  sources: [
    { title: "Runtime update", url: "https://example.com/runtime" },
  ],
});

describe("generateArticleDraft", () => {
  it("does not make a billable web-search request unless explicitly enabled", async () => {
    const fetcher = vi.fn();

    await expect(
      generateArticleDraft("developer tools", {
        apiKey: "test-key",
        model: "test-model",
        webSearchEnabled: false,
        fetcher,
      }),
    ).rejects.toThrow("Web search is disabled");

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("parses a structured article and verifies sources against search citations", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: generatedContent,
              annotations: [
                {
                  type: "url_citation",
                  url_citation: {
                    title: "Runtime update",
                    url: "https://example.com/runtime",
                  },
                },
              ],
            },
          },
        ],
      }),
    );

    const article = await generateArticleDraft("developer tools", {
      apiKey: "test-key",
      model: "test-model",
      webSearchEnabled: true,
      fetcher,
    });

    expect(article.title).toBe("A useful runtime update");
    expect(article.sources[0]?.url).toBe("https://example.com/runtime");
    expect(fetcher).toHaveBeenCalledWith(
      "https://openrouter.ai/api/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-key",
        }),
      }),
    );
  });
});

describe("generateEmbedding", () => {
  it("returns a finite vector from the configured embeddings model", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        data: [{ index: 0, embedding: [0.25, -0.5] }],
      }),
    );

    await expect(
      generateEmbedding("search text", {
        apiKey: "test-key",
        model: "test-embedding-model",
        fetcher,
      }),
    ).resolves.toEqual([0.25, -0.5]);
  });

  it("rejects empty or non-finite embeddings", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        data: [{ index: 0, embedding: [0.1, Number.NaN] }],
      }),
    );

    await expect(
      generateEmbedding("search text", {
        apiKey: "test-key",
        model: "test-embedding-model",
        fetcher,
      }),
    ).rejects.toThrow("OpenRouter returned an invalid embedding");
  });
});
