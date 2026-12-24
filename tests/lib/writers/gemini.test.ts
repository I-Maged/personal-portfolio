import { describe, expect, it, vi } from "vitest";
import { generateGeminiArticleDraft } from "@/lib/writers/gemini";

const firstGroundingUri =
  "https://vertexaisearch.cloud.google.com/grounding-api-redirect/first";
const secondGroundingUri =
  "https://vertexaisearch.cloud.google.com/grounding-api-redirect/second";

const firstFinalUrl = "https://first.example/article";
const secondFinalUrl = "https://second.example/article";

const modelDraft = {
  title: "A useful runtime update",
  summary: "What changed and why developers should care.",
  content: "The update reduces startup work. [1] It also improves tracing. [2]",
  sources: [{ title: "Invented source", url: "https://invented.example/fake" }],
};

const groundingChunks = [
  {
    web: {
      uri: firstGroundingUri,
      title: "First publisher",
      domain: "first.example",
    },
  },
  {
    web: {
      uri: secondGroundingUri,
      title: "Second publisher",
      domain: "second.example",
    },
  },
];

const defaultResolutions: Record<string, string | Error> = {
  [firstGroundingUri]: firstFinalUrl,
  [secondGroundingUri]: secondFinalUrl,
};

function responseWithFinalUrl(url: string): Response {
  const response = new Response(null, { status: 200 });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

function geminiPayload({
  text = JSON.stringify(modelDraft),
  chunks = groundingChunks,
  includeGrounding = true,
}: {
  text?: string;
  chunks?: unknown[];
  includeGrounding?: boolean;
} = {}) {
  const candidate: Record<string, unknown> = {
    index: 0,
    content: {
      role: "model",
      parts: [{ text }],
    },
    finishReason: "STOP",
  };

  if (includeGrounding) {
    candidate.groundingMetadata = {
      webSearchQueries: ["developer tools update"],
      groundingChunks: chunks,
    };
  }

  return { candidates: [candidate] };
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

function makeFetcher({
  payload = geminiPayload(),
  resolutions = defaultResolutions,
}: {
  payload?: unknown;
  resolutions?: Record<string, string | Error>;
} = {}) {
  return vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = requestUrl(input);

      if (url.startsWith("https://generativelanguage.googleapis.com/")) {
        return Response.json(payload);
      }

      const resolution = resolutions[url];
      if (resolution instanceof Error) {
        throw resolution;
      }
      if (typeof resolution === "string") {
        return responseWithFinalUrl(resolution);
      }

      throw new Error(`Unexpected fetch request: ${url} (${init?.method})`);
    },
  );
}

const options = {
  apiKey: "test-key",
  model: "gemini-test-model",
};

describe("generateGeminiArticleDraft", () => {
  it("sends the system instruction separately with Google Search and output limits", async () => {
    const fetcher = makeFetcher();

    await generateGeminiArticleDraft("  developer tools  ", {
      ...options,
      fetcher,
    });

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
              "grounded only in the web search results",
            ),
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: expect.stringContaining("about: developer tools.") }],
        },
      ],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 8192,
      },
    });
    expect(body.contents).toHaveLength(1);
    expect(JSON.stringify(body.contents)).not.toContain('"role":"system"');
  });

  it("maps grounding chunks to resolved ordered sources and ignores model source URLs", async () => {
    const fetcher = makeFetcher();

    const article = await generateGeminiArticleDraft("developer tools", {
      ...options,
      fetcher,
    });

    expect(article).toEqual({
      title: modelDraft.title,
      summary: modelDraft.summary,
      content: modelDraft.content,
      sources: [
        { title: "First publisher", url: firstFinalUrl },
        { title: "Second publisher", url: secondFinalUrl },
      ],
    });

    const redirectCalls = fetcher.mock.calls.filter(([input]) =>
      requestUrl(input).startsWith("https://vertexaisearch.cloud.google.com/"),
    );
    expect(redirectCalls).toHaveLength(2);
    for (const [, init] of redirectCalls) {
      expect(init?.redirect).toBe("follow");
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("parses article JSON wrapped in a code fence", async () => {
    const text = `\`\`\`json\n${JSON.stringify(modelDraft)}\n\`\`\``;
    const fetcher = makeFetcher({
      payload: geminiPayload({ text }),
    });

    const article = await generateGeminiArticleDraft("developer tools", {
      ...options,
      fetcher,
    });

    expect(article.title).toBe(modelDraft.title);
    expect(article.sources.map((source) => source.url)).toEqual([
      firstFinalUrl,
      secondFinalUrl,
    ]);
  });

  it("rejects missing or empty grounding metadata without fetching redirects", async () => {
    for (const payload of [
      geminiPayload({ includeGrounding: false }),
      geminiPayload({ chunks: [] }),
    ]) {
      const fetcher = makeFetcher({ payload });

      await expect(
        generateGeminiArticleDraft("developer tools", {
          ...options,
          fetcher,
        }),
      ).rejects.toThrow(/grounding metadata/i);
      expect(fetcher).toHaveBeenCalledTimes(1);
    }
  });

  it("rejects a citation marker beyond the resolved source count", async () => {
    const fetcher = makeFetcher({
      payload: geminiPayload({
        text: JSON.stringify({
          ...modelDraft,
          content: "The update reduces startup work. [2]",
        }),
        chunks: [groundingChunks[0]],
      }),
    });

    await expect(
      generateGeminiArticleDraft("developer tools", {
        ...options,
        fetcher,
      }),
    ).rejects.toThrow("Article cites a source that is not listed");
  });

  it("fails with the source name when a grounding redirect does not leave the Google host", async () => {
    const fetcher = makeFetcher({
      resolutions: {
        [firstGroundingUri]: firstFinalUrl,
        [secondGroundingUri]:
          "https://vertexaisearch.cloud.google.com/grounding-api-redirect/stuck",
      },
    });

    await expect(
      generateGeminiArticleDraft("developer tools", {
        ...options,
        fetcher,
      }),
    ).rejects.toThrow(
      'Gemini grounding source "Second publisher" did not resolve to a public http(s) URL',
    );
  });

  it("fails with the source name when resolving a grounding redirect throws", async () => {
    const fetcher = makeFetcher({
      resolutions: {
        [firstGroundingUri]: firstFinalUrl,
        [secondGroundingUri]: new Error("network unavailable"),
      },
    });

    await expect(
      generateGeminiArticleDraft("developer tools", {
        ...options,
        fetcher,
      }),
    ).rejects.toThrow(
      'Gemini grounding source "Second publisher" could not be resolved',
    );
  });

  it("rejects non-http(s) final URLs", async () => {
    const fetcher = makeFetcher({
      resolutions: {
        [firstGroundingUri]: "ftp://first.example/article",
        [secondGroundingUri]: secondFinalUrl,
      },
    });

    await expect(
      generateGeminiArticleDraft("developer tools", {
        ...options,
        fetcher,
      }),
    ).rejects.toThrow(
      'Gemini grounding source "First publisher" did not resolve to a public http(s) URL',
    );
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
        generateGeminiArticleDraft("developer tools", {
          ...options,
          fetcher,
        }),
      ).rejects.toThrow(
        /Gemini writing request failed \(503\)|malformed JSON|incomplete writing response/,
      );
    }
  });
});
