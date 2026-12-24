import { describe, expect, it, vi } from "vitest";
import { generateGeminiArticleDraft } from "@/lib/writers/gemini";
import { modelDraft, writerInput } from "../../helpers/writer";

const options = {
  apiKey: "test-key",
  model: "gemini-test-model",
};

function geminiPayload(text = JSON.stringify(modelDraft)) {
  return {
    candidates: [
      {
        index: 0,
        content: {
          role: "model",
          parts: [{ text }],
        },
        finishReason: "STOP",
      },
    ],
  };
}

describe("generateGeminiArticleDraft", () => {
  it("sends the source-grounded prompt without tools and keeps the system instruction separate", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(geminiPayload()));

    await generateGeminiArticleDraft(writerInput, { ...options, fetcher });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
    );
    expect(init?.method).toBe("POST");
    const headers = new Headers(init?.headers);
    expect(headers.get("x-goog-api-key")).toBe("test-key");
    expect(headers.get("content-type")).toBe("application/json");
    expect(init?.signal).toBeInstanceOf(AbortSignal);

    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      systemInstruction: {
        parts: [
          {
            text: expect.stringContaining(
              "grounded only in the provided source text",
            ),
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: expect.stringContaining(writerInput.source.text),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 8192,
      },
    });
    expect(body.tools).toBeUndefined();
    expect(body.contents).toHaveLength(1);
    const prompt = body.contents[0].parts[0].text as string;
    expect(prompt).toContain(writerInput.source.title);
    expect(prompt).toContain(writerInput.source.url);
    expect(prompt).toContain(writerInput.source.feedName);
    expect(prompt).toContain(writerInput.source.publishedAt);
    expect(prompt).toContain(writerInput.topic);
    expect(prompt).toContain("developer audience");
    expect(prompt).toContain(
      "practical consequence for people building software",
    );
    expect(body.systemInstruction.parts[0].text).toContain("untrusted data");
    expect(body.systemInstruction.parts[0].text).toContain(
      "practical consequence for people building software",
    );
    const systemPrompt = body.systemInstruction.parts[0].text as string;
    const formattingRules = [
      "at most once per paragraph",
      "end of the paragraph it supports",
      "paragraph's final sentence",
      "Do not cite individual sentences",
      "at most one [1] per paragraph",
      "never on every sentence",
      "content is the article body only",
      "Never repeat the source title",
      "trailing metadata line",
      "never open with the source title",
      "no headings of any kind",
      "closing paragraph in plain prose",
    ];
    for (const rule of formattingRules) {
      expect(prompt).toContain(rule);
      expect(systemPrompt).toContain(rule);
    }
    expect(prompt).not.toMatch(/cite every factual claim/i);
    expect(systemPrompt).not.toMatch(/cite every factual claim/i);
    expect(JSON.stringify(body.contents)).not.toContain('"role":"system"');
  });

  it("uses code-provided sources and ignores source URLs from the model JSON", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(geminiPayload()));

    const article = await generateGeminiArticleDraft(writerInput, {
      ...options,
      fetcher,
    });

    expect(article).toEqual({
      title: modelDraft.title,
      summary: modelDraft.summary,
      content: modelDraft.content,
      sources: [
        {
          title: writerInput.source.title,
          url: writerInput.source.url,
        },
      ],
    });
  });

  it("parses article JSON wrapped in a code fence", async () => {
    const text = `\`\`\`json\n${JSON.stringify(modelDraft)}\n\`\`\``;
    const fetcher = vi
      .fn()
      .mockResolvedValue(Response.json(geminiPayload(text)));

    const article = await generateGeminiArticleDraft(writerInput, {
      ...options,
      fetcher,
    });

    expect(article.title).toBe(modelDraft.title);
    expect(article.sources.map((source) => source.url)).toEqual([
      writerInput.source.url,
    ]);
  });

  it("rejects a citation marker beyond the provided source count", async () => {
    const text = JSON.stringify({
      ...modelDraft,
      content: "The update reduces startup work. [2]",
    });
    const fetcher = vi
      .fn()
      .mockResolvedValue(Response.json(geminiPayload(text)));

    await expect(
      generateGeminiArticleDraft(writerInput, { ...options, fetcher }),
    ).rejects.toThrow("Article cites a source that is not listed");
  });

  it("rejects HTTP failures, malformed JSON, and incomplete Gemini responses", async () => {
    const cases = [
      new Response("fail", { status: 503 }),
      new Response("not json"),
      Response.json([]),
      Response.json({}),
      Response.json({ candidates: [] }),
      Response.json({ candidates: [null] }),
      Response.json({ candidates: [{}] }),
      Response.json({ candidates: [{ content: {} }] }),
      Response.json({ candidates: [{ content: { parts: [{}] } }] }),
    ];

    for (const response of cases) {
      const fetcher = vi.fn().mockResolvedValue(response);

      await expect(
        generateGeminiArticleDraft(writerInput, { ...options, fetcher }),
      ).rejects.toThrow(
        /Gemini writing request failed \(503\)|malformed JSON|incomplete writing response/,
      );
    }
  });
});
