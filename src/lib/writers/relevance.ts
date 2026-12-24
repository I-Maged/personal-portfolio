import type { FeedItem } from "@/lib/feeds/parse";
import {
  parseRelevanceGateResponse,
  RELEVANCE_GATE_SYSTEM_INSTRUCTION,
  buildRelevanceGatePrompt,
  type RelevanceGateDecision,
} from "@/lib/feeds/relevance";

type GateOptions = {
  apiKey: string;
  model: string;
  fetcher?: typeof fetch;
};

const GATE_TIMEOUT_MS = 30_000;
const GATE_MAX_OUTPUT_TOKENS = 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(
  response: Response,
  provider: string,
): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error(`${provider} relevance gate returned malformed JSON`);
  }
}

function validateOptions(options: GateOptions, provider: string): void {
  if (!options.apiKey || !options.model) {
    throw new Error(`${provider} relevance gate configuration is incomplete`);
  }
}

export async function generateGeminiRelevanceDecision(
  candidates: FeedItem[],
  options: GateOptions,
): Promise<RelevanceGateDecision> {
  validateOptions(options, "Gemini");
  if (!options.model.startsWith("gemini")) {
    throw new Error('Gemini relevance gate model must start with "gemini"');
  }

  const fetcher = options.fetcher ?? fetch;
  const response = await fetcher(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      options.model,
    )}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": options.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: RELEVANCE_GATE_SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildRelevanceGatePrompt(candidates) }],
          },
        ],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: GATE_MAX_OUTPUT_TOKENS,
        },
      }),
      signal: AbortSignal.timeout(GATE_TIMEOUT_MS),
    },
  );

  if (!response.ok) {
    throw new Error(
      `Gemini relevance gate request failed (${response.status})`,
    );
  }

  const body = await readJson(response, "Gemini");
  if (!isRecord(body) || !Array.isArray(body.candidates)) {
    throw new Error("Gemini relevance gate returned an incomplete response");
  }

  const candidate = body.candidates[0];
  if (
    !isRecord(candidate) ||
    !isRecord(candidate.content) ||
    !Array.isArray(candidate.content.parts)
  ) {
    throw new Error("Gemini relevance gate returned an incomplete response");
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
    throw new Error("Gemini relevance gate returned an incomplete response");
  }

  return parseRelevanceGateResponse(text, candidates.length);
}

export async function generateOpenRouterRelevanceDecision(
  candidates: FeedItem[],
  options: GateOptions,
): Promise<RelevanceGateDecision> {
  validateOptions(options, "OpenRouter");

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
        temperature: 0,
        max_tokens: GATE_MAX_OUTPUT_TOKENS,
        messages: [
          {
            role: "system",
            content: RELEVANCE_GATE_SYSTEM_INSTRUCTION,
          },
          {
            role: "user",
            content: buildRelevanceGatePrompt(candidates),
          },
        ],
      }),
      signal: AbortSignal.timeout(GATE_TIMEOUT_MS),
    },
  );

  if (!response.ok) {
    throw new Error(
      `OpenRouter relevance gate request failed (${response.status})`,
    );
  }

  const body = await readJson(response, "OpenRouter");
  if (!isRecord(body) || !Array.isArray(body.choices)) {
    throw new Error(
      "OpenRouter relevance gate returned an incomplete response",
    );
  }

  const firstChoice = body.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    throw new Error(
      "OpenRouter relevance gate returned an incomplete response",
    );
  }

  const content = firstChoice.message.content;
  if (typeof content !== "string") {
    throw new Error(
      "OpenRouter relevance gate returned an incomplete response",
    );
  }

  return parseRelevanceGateResponse(content, candidates.length);
}
