import { describe, expect, it, vi } from "vitest";
import { generateArticleDraft, generateEmbedding } from "@/lib/openrouter";

const generatedContent = JSON.stringify({
  title: "A useful runtime update",
  summary: "What changed and why developers should care.",
  content: "The update reduces unnecessary startup work. [1]",
  sources: [{ title: "Runtime update", url: "https://example.com/runtime" }],
});

const annotations = [
  {
    type: "url_citation",
    url_citation: {
      title: "Runtime update",
      url: "https://example.com/runtime",
    },
  },
];

const writingOptions = {
  apiKey: "test-key",
  model: "test-model",
  webSearchEnabled: true,
};

describe("generateArticleDraft", () => {
  it("does not make a billable web-search request unless explicitly enabled", async () => {
    const fetcher = vi.fn();

    await expect(
      generateArticleDraft("developer tools", {
        ...writingOptions,
        webSearchEnabled: false,
        fetcher,
      }),
    ).rejects.toThrow("Web search is disabled");

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("parses a structured article and verifies sources against search citations", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: generatedContent, annotations } }],
      }),
    );

    const article = await generateArticleDraft("developer tools", {
      ...writingOptions,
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

  it("sends the writer model, web-search plugin, and trimmed topic in the request", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: generatedContent, annotations } }],
      }),
    );

    await generateArticleDraft("  developer tools  ", {
      ...writingOptions,
      fetcher,
    });

    const body = JSON.parse(fetcher.mock.calls[0]![1].body as string);
    expect(body).toMatchObject({
      model: "test-model",
      temperature: 0.5,
      max_tokens: 8192,
      plugins: [{ id: "web", max_results: 5 }],
    });
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[1]).toEqual({
      role: "user",
      content: expect.stringContaining("about: developer tools."),
    });
    expect(fetcher.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects incomplete writer configuration before making a request", async () => {
    const fetcher = vi.fn();

    for (const options of [
      { ...writingOptions, apiKey: "" },
      { ...writingOptions, model: "" },
    ]) {
      await expect(
        generateArticleDraft("developer tools", { ...options, fetcher }),
      ).rejects.toThrow("OpenRouter writing configuration is incomplete");
    }
    await expect(
      generateArticleDraft("   ", { ...writingOptions, fetcher }),
    ).rejects.toThrow("OpenRouter writing configuration is incomplete");

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports HTTP failures from the writing endpoint", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("fail", { status: 500 }));

    await expect(
      generateArticleDraft("developer tools", { ...writingOptions, fetcher }),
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
        generateArticleDraft("developer tools", { ...writingOptions, fetcher }),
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
