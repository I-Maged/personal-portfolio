import { describe, expect, it, vi } from "vitest";
import {
  generateOpenRouterRelevanceDecision,
  generateGeminiRelevanceDecision,
} from "@/lib/writers/relevance";
import {
  BEAT_DEFINITION,
  buildRelevanceGatePrompt,
  GATE_CANDIDATE_LIMIT,
  parseRelevanceGateResponse,
} from "@/lib/feeds/relevance";
import type { FeedItem } from "@/lib/feeds/parse";

function item(index: number): FeedItem {
  return {
    title: `Developer story ${index}`,
    url: `https://example.com/story-${index}`,
    summary: "A practical software engineering update.",
    publishedAt: new Date("2026-12-24T10:00:00.000Z"),
    feedName: "Example Feed",
  };
}

describe("relevance gate prompt and parser", () => {
  it("includes the explicit beat definition and candidate metadata", () => {
    const candidates = Array.from({ length: 15 }, (_, index) =>
      item(index + 1),
    );
    const prompt = buildRelevanceGatePrompt(candidates);

    expect(prompt).toContain(BEAT_DEFINITION);
    expect(prompt).toContain("AI and software engineering");
    expect(prompt).toContain("general news, politics, history");
    expect(prompt).toContain("Candidates:");
    expect(prompt).toContain(`[${GATE_CANDIDATE_LIMIT}]`);
    expect(prompt).toContain(candidates[0]!.title);
    expect(prompt).toContain(candidates[0]!.url);
  });

  it("parses ordered candidate choices and one-line reasons", () => {
    expect(
      parseRelevanceGateResponse(
        JSON.stringify({ choices: [2, 1, 2], reason: "Fits the beat." }),
        3,
      ),
    ).toEqual({ choices: [1, 0], reason: "Fits the beat." });
  });

  it("parses none as empty choices", () => {
    expect(
      parseRelevanceGateResponse(
        '```json\n{"choices":[],"reason":"Only general news today."}\n```',
        3,
      ),
    ).toEqual({ choices: [], reason: "Only general news today." });
  });

  it("collapses multiline reasons into one line", () => {
    expect(
      parseRelevanceGateResponse(
        JSON.stringify({
          choices: [1],
          reason: "  First line\nsecond line  ",
        }),
        2,
      ),
    ).toEqual({ choices: [0], reason: "First line second line" });
  });

  it("rejects malformed JSON, missing reasons, and out-of-range indices", () => {
    const invalid = [
      "not json",
      JSON.stringify({ choices: [1], reason: "" }),
      JSON.stringify({ choices: [0], reason: "Bad zero." }),
      JSON.stringify({ choices: [4], reason: "Out of range." }),
      JSON.stringify({ choices: [1.5], reason: "Not an integer." }),
      JSON.stringify({ reason: "Missing choices." }),
    ];

    for (const raw of invalid) {
      expect(() => parseRelevanceGateResponse(raw, 3)).toThrow(
        /Relevance gate returned/,
      );
    }
  });
});

describe("relevance gate provider requests", () => {
  it("sends one Gemini gate request with beat prompt, temperature 0, and no tools", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    choices: [2, 1],
                    reason: "Both are developer infrastructure stories.",
                  }),
                },
              ],
            },
          },
        ],
      }),
    );
    const candidates = [item(1), item(2)];

    await expect(
      generateGeminiRelevanceDecision(candidates, {
        apiKey: "gate-key",
        model: "gemini-test-model",
        fetcher,
      }),
    ).resolves.toEqual({
      choices: [1, 0],
      reason: "Both are developer infrastructure stories.",
    });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
    );
    const body = JSON.parse(String(init?.body));
    expect(body.tools).toBeUndefined();
    expect(body.generationConfig).toEqual({
      temperature: 0,
      maxOutputTokens: 1024,
    });
    expect(body.contents[0].parts[0].text).toContain(BEAT_DEFINITION);
    expect(JSON.stringify(body)).not.toContain('"tools"');
  });

  it("sends one OpenRouter gate request without plugins and maps the decision", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                choices: [1],
                reason: "Relevant engineering release.",
              }),
            },
          },
        ],
      }),
    );

    await expect(
      generateOpenRouterRelevanceDecision([item(1), item(2)], {
        apiKey: "openrouter-key",
        model: "openrouter/model",
        fetcher,
      }),
    ).resolves.toEqual({
      choices: [0],
      reason: "Relevant engineering release.",
    });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      model: "openrouter/model",
      temperature: 0,
      max_tokens: 1024,
    });
    expect(body.plugins).toBeUndefined();
    expect(body.messages[0].content).toContain("untrusted data");
    expect(body.messages[1].content).toContain(BEAT_DEFINITION);
  });
});
