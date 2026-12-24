import { describe, expect, it, vi } from "vitest";
import { generateArticleDraft, generateEmbedding } from "@/lib/openrouter";
import { modelDraft, writerInput } from "../helpers/writer";

const generatedContent = JSON.stringify(modelDraft);

const writingOptions = {
  apiKey: "test-key",
  model: "test-model",
};

describe("generateArticleDraft", () => {
  it("parses an article and uses code-provided sources instead of annotations", async () => {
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
                    title: "Untrusted annotation",
                    url: "https://untrusted.example/story",
                  },
                },
              ],
            },
          },
        ],
      }),
    );

    const article = await generateArticleDraft(writerInput, {
      ...writingOptions,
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

  it("sends the model, output limits, and source-grounded prompt without web search plugins", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: generatedContent } }],
      }),
    );

    await generateArticleDraft(writerInput, {
      ...writingOptions,
      fetcher,
    });

    const body = JSON.parse(fetcher.mock.calls[0]![1].body as string);
    expect(body).toMatchObject({
      model: "test-model",
      temperature: 0.5,
      max_tokens: 8192,
    });
    expect(body.plugins).toBeUndefined();
    expect(body.messages[0]).toEqual({
      role: "system",
      content: expect.stringContaining("provided source text"),
    });
    expect(body.messages[1].role).toBe("user");
    expect(body.messages[1].content).toContain(writerInput.source.text);
    expect(body.messages[1].content).toContain(writerInput.source.url);
    expect(body.messages[1].content).toContain("developer audience");
    expect(body.messages[1].content).toContain(
      "practical consequence for people building software",
    );
    const systemPrompt = body.messages[0].content as string;
    const userPrompt = body.messages[1].content as string;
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
      expect(systemPrompt).toContain(rule);
      expect(userPrompt).toContain(rule);
    }
    expect(systemPrompt).not.toMatch(/cite every factual claim/i);
    expect(userPrompt).not.toMatch(/cite every factual claim/i);
    expect(fetcher.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects incomplete writer configuration before making a request", async () => {
    const fetcher = vi.fn();

    for (const options of [
      { ...writingOptions, apiKey: "" },
      { ...writingOptions, model: "" },
    ]) {
      await expect(
        generateArticleDraft(writerInput, { ...options, fetcher }),
      ).rejects.toThrow("OpenRouter writing configuration is incomplete");
    }
    await expect(
      generateArticleDraft(
        { ...writerInput, topic: "   " },
        { ...writingOptions, fetcher },
      ),
    ).rejects.toThrow("OpenRouter writing configuration is incomplete");

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports HTTP failures from the writing endpoint", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("fail", { status: 500 }));

    await expect(
      generateArticleDraft(writerInput, { ...writingOptions, fetcher }),
    ).rejects.toThrow("OpenRouter writing request failed (500)");
  });

  it("rejects malformed or incomplete writing responses", async () => {
    const cases = [
      new Response("not json"),
      Response.json([]),
      Response.json({}),
      Response.json({ choices: "nope" }),
      Response.json({ choices: [] }),
      Response.json({ choices: [null] }),
      Response.json({ choices: [{}] }),
      Response.json({ choices: [{ message: { content: 42 } }] }),
    ];

    for (const response of cases) {
      const fetcher = vi.fn().mockResolvedValue(response);
      await expect(
        generateArticleDraft(writerInput, { ...writingOptions, fetcher }),
      ).rejects.toThrow(/malformed JSON|incomplete writing response/);
    }
  });
});

describe("generateEmbedding", () => {
  const embeddingOptions = {
    apiKey: "test-key",
    model: "test-embedding-model",
  };

  it("returns a finite vector from the configured embeddings model", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        data: [{ index: 0, embedding: [0.25, -0.5] }],
      }),
    );

    await expect(
      generateEmbedding("search text", { ...embeddingOptions, fetcher }),
    ).resolves.toEqual([0.25, -0.5]);

    const body = JSON.parse(fetcher.mock.calls[0]![1].body as string);
    expect(body).toEqual({
      model: "test-embedding-model",
      input: "search text",
      encoding_format: "float",
    });
    expect(fetcher.mock.calls[0]![0]).toBe(
      "https://openrouter.ai/api/v1/embeddings",
    );
  });

  it("trims the text before embedding it", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(Response.json({ data: [{ embedding: [0.1] }] }));

    await generateEmbedding("  search text  ", {
      ...embeddingOptions,
      fetcher,
    });

    expect(JSON.parse(fetcher.mock.calls[0]![1].body as string).input).toBe(
      "search text",
    );
  });

  it("rejects empty or non-finite embeddings", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        data: [{ index: 0, embedding: [0.1, Number.NaN] }],
      }),
    );

    await expect(
      generateEmbedding("search text", { ...embeddingOptions, fetcher }),
    ).rejects.toThrow("OpenRouter returned an invalid embedding");
  });

  it("rejects incomplete embedding configuration without a request", async () => {
    const fetcher = vi.fn();

    for (const options of [
      { ...embeddingOptions, apiKey: "" },
      { ...embeddingOptions, model: "" },
    ]) {
      await expect(
        generateEmbedding("search text", { ...options, fetcher }),
      ).rejects.toThrow("OpenRouter embedding configuration is incomplete");
    }
    await expect(
      generateEmbedding("   ", { ...embeddingOptions, fetcher }),
    ).rejects.toThrow("OpenRouter embedding configuration is incomplete");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports HTTP failures and malformed embedding responses", async () => {
    const responses = [
      new Response("fail", { status: 429 }),
      new Response("not json"),
      Response.json([]),
      Response.json({}),
      Response.json({ data: "nope" }),
      Response.json({ data: [] }),
      Response.json({ data: [null] }),
      Response.json({ data: [{ embedding: [] }] }),
      Response.json({ data: [{ embedding: [0.1, "bad"] }] }),
    ];

    for (const response of responses) {
      const fetcher = vi.fn().mockResolvedValue(response);
      await expect(
        generateEmbedding("search text", { ...embeddingOptions, fetcher }),
      ).rejects.toThrow(/failed \(|malformed JSON|invalid embedding/);
    }
  });
});
