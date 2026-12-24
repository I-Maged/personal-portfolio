import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  generateArticleDraft,
  selectRelevantCandidates,
} from "@/lib/writers/provider";
import { BEAT_DEFINITION } from "@/lib/feeds/relevance";
import { modelDraft, writerInput } from "../../helpers/writer";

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

const geminiPayload = {
  candidates: [
    {
      index: 0,
      content: { role: "model", parts: [{ text: JSON.stringify(modelDraft) }] },
      finishReason: "STOP",
    },
  ],
};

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

  it("defaults to Gemini and writes from the supplied feed source", async () => {
    process.env.GEMINI_API_KEY = "gemini-key";
    process.env.WRITER_MODEL = "gemini-test-model";
    const fetcher = vi.fn().mockResolvedValue(Response.json(geminiPayload));
    vi.stubGlobal("fetch", fetcher);

    const article = await generateArticleDraft(writerInput);

    expect(article.sources).toEqual([
      { title: writerInput.source.title, url: writerInput.source.url },
    ]);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
    );
    const body = JSON.parse(String(init?.body));
    expect(body.tools).toBeUndefined();
    expect(body.contents[0].parts[0].text).toContain(writerInput.source.text);
  });

  it("uses the OpenRouter fallback when explicitly selected without web search plugins", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_WRITER_MODEL = "openrouter/writer";
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: JSON.stringify(modelDraft) } }],
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const article = await generateArticleDraft(writerInput);

    expect(article.sources).toEqual([
      { title: writerInput.source.title, url: writerInput.source.url },
    ]);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      model: "openrouter/writer",
      temperature: 0.5,
      max_tokens: 8192,
    });
    expect(body.plugins).toBeUndefined();
    expect(body.messages[0]).toEqual({
      role: "system",
      content: expect.stringContaining("provided source text"),
    });
    expect(body.messages[1].content).toContain(writerInput.source.text);
  });

  it("sends at most 15 candidates to the relevance gate and maps indices back to items", async () => {
    process.env.GEMINI_API_KEY = "gemini-key";
    process.env.WRITER_MODEL = "gemini-test-model";
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    choices: [2, 16],
                    reason:
                      "The first choice is developer infrastructure news.",
                  }),
                },
              ],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    const candidates = Array.from({ length: 17 }, (_, index) => ({
      title: `Candidate ${index + 1}`,
      url: `https://example.com/candidate-${index + 1}`,
      summary: "Summary",
      publishedAt: new Date("2026-12-24T10:00:00.000Z"),
      feedName: "Example Feed",
    }));

    await expect(selectRelevantCandidates(candidates)).rejects.toThrow(
      "Relevance gate returned an invalid candidate index",
    );

    const [requestUrl, requestInit] = fetcher.mock.calls[0]!;
    expect(requestUrl).toContain("gemini-test-model:generateContent");
    const body = JSON.parse(String(requestInit?.body));
    const prompt = body.contents[0].parts[0].text as string;
    expect(prompt).toContain(BEAT_DEFINITION);
    expect(prompt).toContain("[15] Title: Candidate 15");
    expect(prompt).not.toContain("Candidate 16");

    fetcher.mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    choices: [2, 15],
                    reason: "Relevant developer stories.",
                  }),
                },
              ],
            },
          },
        ],
      }),
    );
    const result = await selectRelevantCandidates(candidates);
    expect(result.reason).toBe("Relevant developer stories.");
    expect(result.choices.map((item) => item.url)).toEqual([
      "https://example.com/candidate-2",
      "https://example.com/candidate-15",
    ]);
  });

  it("uses OpenRouter for the relevance gate when WRITER_PROVIDER selects it", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_WRITER_MODEL = "openrouter/gate-model";
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                choices: [2],
                reason: "Relevant developer tooling story.",
              }),
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    const candidates = [
      {
        title: "General news",
        url: "https://example.com/general",
        summary: "Politics.",
        publishedAt: new Date("2026-12-24T10:00:00.000Z"),
        feedName: "Example Feed",
      },
      {
        title: "Developer tooling release",
        url: "https://example.com/tooling",
        summary: "A new CLI for developers.",
        publishedAt: new Date("2026-12-24T09:00:00.000Z"),
        feedName: "Example Feed",
      },
    ];

    const result = await selectRelevantCandidates(candidates);

    expect(result.reason).toBe("Relevant developer tooling story.");
    expect(result.choices).toEqual([candidates[1]]);
    const [requestUrl, requestInit] = fetcher.mock.calls[0]!;
    expect(requestUrl).toBe("https://openrouter.ai/api/v1/chat/completions");
    const body = JSON.parse(String(requestInit?.body));
    expect(body).toMatchObject({
      model: "openrouter/gate-model",
      temperature: 0,
      max_tokens: 1024,
    });
    expect(body.plugins).toBeUndefined();
    expect(body.messages[1].content).toContain(BEAT_DEFINITION);
  });

  it("requires OpenRouter gate configuration before making a request", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(selectRelevantCandidates([])).rejects.toThrow(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before selecting articles",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects unknown providers without making a request", async () => {
    process.env.WRITER_PROVIDER = "other";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      'Unsupported WRITER_PROVIDER "other"',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires complete Gemini configuration and a Gemini model id before a request", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      "Set GEMINI_API_KEY and WRITER_MODEL before generating articles",
    );

    process.env.GEMINI_API_KEY = "gemini-key";
    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      "Set GEMINI_API_KEY and WRITER_MODEL before generating articles",
    );

    process.env.WRITER_MODEL = "not-a-gemini-model";
    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      'WRITER_MODEL must be a Gemini model id starting with "gemini"',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires OpenRouter key and model before making a fallback request", async () => {
    process.env.WRITER_PROVIDER = "openrouter";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before generating articles",
    );

    process.env.OPENROUTER_API_KEY = "openrouter-key";
    await expect(generateArticleDraft(writerInput)).rejects.toThrow(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before generating articles",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
