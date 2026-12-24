import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateArticleDraft } from "@/lib/writers/provider";

const ENV_KEYS = [
  "WRITER_PROVIDER",
  "WRITER_MODEL",
  "GEMINI_API_KEY",
  "OPENROUTER_API_KEY",
  "OPENROUTER_WRITER_MODEL",
  "OPENROUTER_ENABLE_WEB_SEARCH",
] as const;

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

const modelDraft = JSON.stringify({
  title: "A useful runtime update",
  summary: "What changed and why developers should care.",
  content: "The update reduces startup work. [1]",
  sources: [{ title: "Grounded source", url: "https://example.com/runtime" }],
});

function responseWithFinalUrl(url: string): Response {
  const response = new Response(null, { status: 200 });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

describe("writer provider", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of ENV_KEYS) {
      const value = originalEnv[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it("defaults to Gemini and stores publisher URLs resolved from grounding redirects", async () => {
    process.env.GEMINI_API_KEY = "gemini-key";
    process.env.WRITER_MODEL = "gemini-test-model";
    const fetcher = vi.fn(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = requestUrl(input);
        if (url.startsWith("https://generativelanguage.googleapis.com/")) {
          return Response.json({
            candidates: [
              {
                content: { parts: [{ text: modelDraft }] },
                groundingMetadata: {
                  groundingChunks: [
                    {
                      web: {
                        uri: "https://vertexaisearch.cloud.google.com/grounding-api-redirect/source",
                        title: "Grounded source",
                        domain: "example.com",
                      },
                    },
                  ],
                },
              },
            ],
          });
        }
        if (url.startsWith("https://vertexaisearch.cloud.google.com/")) {
          return responseWithFinalUrl("https://example.com/runtime");
        }
        throw new Error(`Unexpected fetch: ${url}`);
      },
    );
    vi.stubGlobal("fetch", fetcher);

    const article = await generateArticleDraft("developer tools");

    expect(article.sources).toEqual([
      { title: "Grounded source", url: "https://example.com/runtime" },
    ]);
    expect(fetcher.mock.calls[0]![0]).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
    );
  });

  it("uses the OpenRouter fallback when explicitly selected and parses search annotations", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_WRITER_MODEL = "openrouter/writer";
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "true";
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: modelDraft,
              annotations: [
                {
                  type: "url_citation",
                  url_citation: {
                    title: "Grounded source",
                    url: "https://example.com/runtime",
                  },
                },
              ],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const article = await generateArticleDraft("developer tools");

    expect(article.sources).toEqual([
      { title: "Grounded source", url: "https://example.com/runtime" },
    ]);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: "openrouter/writer",
      plugins: [{ id: "web", max_results: 5 }],
    });
  });

  it("rejects unknown providers without making a request", async () => {
    process.env.WRITER_PROVIDER = "other";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      'Unsupported WRITER_PROVIDER "other"',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires complete Gemini configuration and a Gemini model id before a request", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      "Set GEMINI_API_KEY and WRITER_MODEL before generating articles",
    );

    process.env.GEMINI_API_KEY = "gemini-key";
    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      "Set GEMINI_API_KEY and WRITER_MODEL before generating articles",
    );

    process.env.WRITER_MODEL = "not-a-gemini-model";
    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      'WRITER_MODEL must be a Gemini model id starting with "gemini"',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires the explicit OpenRouter fallback settings before a request", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before generating articles",
    );

    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_WRITER_MODEL = "openrouter/writer";
    process.env.OPENROUTER_ENABLE_WEB_SEARCH = "false";

    await expect(generateArticleDraft("developer tools")).rejects.toThrow(
      "Set OPENROUTER_ENABLE_WEB_SEARCH=true to enable the billable web-search plugin",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
