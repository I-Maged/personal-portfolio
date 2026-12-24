import type { ArticleDraft } from "@/lib/blog/article";
import { parseSourceGroundedDraft } from "@/lib/writers/draft";
import {
  ARTICLE_SYSTEM_INSTRUCTION,
  buildArticlePrompt,
} from "@/lib/writers/prompts";
import type { WriterInput } from "@/lib/writers/types";

type OpenRouterOptions = {
  apiKey: string;
  model: string;
  fetcher?: typeof fetch;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("OpenRouter returned malformed JSON");
  }
}

export async function generateArticleDraft(
  input: WriterInput,
  options: OpenRouterOptions,
): Promise<ArticleDraft> {
  if (!options.apiKey || !options.model || !input.topic.trim()) {
    throw new Error("OpenRouter writing configuration is incomplete");
  }

  const fetcher = options.fetcher ?? fetch;
  const response = await fetcher(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: options.model,
        temperature: 0.5,
        // max_tokens: 1200,
        max_tokens: 8192,
        // include_reasoning: false,
        messages: [
          {
            role: "system",
            content: ARTICLE_SYSTEM_INSTRUCTION,
          },
          {
            role: "user",
            content: buildArticlePrompt(input),
          },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );

  if (!response.ok) {
    throw new Error(`OpenRouter writing request failed (${response.status})`);
  }

  const body = await readJson(response);
  if (!isRecord(body) || !Array.isArray(body.choices)) {
    throw new Error("OpenRouter returned an incomplete writing response");
  }

  const firstChoice = body.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    throw new Error("OpenRouter returned an incomplete writing response");
  }

  const message = firstChoice.message;
  if (typeof message.content !== "string") {
    throw new Error("OpenRouter returned an incomplete writing response");
  }

  return parseSourceGroundedDraft(message.content, input.source);
}

export async function generateEmbedding(
  text: string,
  options: OpenRouterOptions,
): Promise<number[]> {
  if (!options.apiKey || !options.model || !text.trim()) {
    throw new Error("OpenRouter embedding configuration is incomplete");
  }

  const fetcher = options.fetcher ?? fetch;
  const response = await fetcher("https://openrouter.ai/api/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: options.model,
      input: text.trim(),
      encoding_format: "float",
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter embedding request failed (${response.status})`);
  }

  const body = await readJson(response);
  if (!isRecord(body) || !Array.isArray(body.data)) {
    throw new Error("OpenRouter returned an invalid embedding");
  }

  const firstResult = body.data[0];
  if (
    !isRecord(firstResult) ||
    !Array.isArray(firstResult.embedding) ||
    firstResult.embedding.length === 0 ||
    !firstResult.embedding.every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  ) {
    throw new Error("OpenRouter returned an invalid embedding");
  }

  return firstResult.embedding;
}
