import type { ArticleDraft, ArticleSource } from "@/lib/blog/article";
import { parseSourceGroundedDraft } from "@/lib/writers/draft";
import {
  ARTICLE_SYSTEM_INSTRUCTION,
  buildArticlePrompt,
} from "@/lib/writers/prompts";
import type { WriterInput } from "@/lib/writers/types";

type GeminiArticleOptions = {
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
    throw new Error("Gemini returned malformed JSON");
  }
}

export async function generateGeminiArticleDraft(
  input: WriterInput,
  options: GeminiArticleOptions,
): Promise<ArticleDraft> {
  const normalizedTopic = input.topic.trim();
  const model = options.model.trim();

  if (!options.apiKey || !model || !normalizedTopic) {
    throw new Error("Gemini writing configuration is incomplete");
  }
  if (!model.startsWith("gemini")) {
    throw new Error('Gemini writer model must start with "gemini"');
  }

  const fetcher = options.fetcher ?? fetch;
  const response = await fetcher(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": options.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: ARTICLE_SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildArticlePrompt(input) }],
          },
        ],
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 8192,
        },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini writing request failed (${response.status})`);
  }

  const body = await readJson(response);
  if (!isRecord(body) || !Array.isArray(body.candidates)) {
    throw new Error("Gemini returned an incomplete writing response");
  }

  const candidate = body.candidates[0];
  if (
    !isRecord(candidate) ||
    !isRecord(candidate.content) ||
    !Array.isArray(candidate.content.parts)
  ) {
    throw new Error("Gemini returned an incomplete writing response");
  }

  const text = candidate.content.parts
    .filter(
      (part): part is Record<string, unknown> & { text: string } =>
        isRecord(part) &&
        part.thought !== true &&
        typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");

  if (!text) {
    throw new Error("Gemini returned an incomplete writing response");
  }

  const source: ArticleSource = {
    title: input.source.title,
    url: input.source.url,
  };
  return parseSourceGroundedDraft(text, source);
}
