import {
  parseArticleDraft,
  type ArticleDraft,
  type ArticleSource,
} from "@/lib/blog/article";
import {
  ARTICLE_SYSTEM_INSTRUCTION,
  buildArticlePrompt,
} from "@/lib/writers/prompts";

type GeminiArticleOptions = {
  apiKey: string;
  model: string;
  fetcher?: typeof fetch;
};

type GroundingReference = {
  index: number;
  title: string;
  uri: string;
};

const GOOGLE_GROUNDING_REDIRECT_HOST = "vertexaisearch.cloud.google.com";
const SOURCE_RESOLUTION_TIMEOUT_MS = 10_000;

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

function unwrapJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(
    /^```(?:json)?[^\S\r\n]*(?:\r?\n)?([\s\S]*?)(?:\r?\n)?```$/i,
  );

  return (fenced ? fenced[1]! : trimmed).trim();
}

function readGroundingChunks(
  candidate: Record<string, unknown>,
): GroundingReference[] {
  const metadata = candidate.groundingMetadata;
  if (
    !isRecord(metadata) ||
    !Array.isArray(metadata.groundingChunks) ||
    metadata.groundingChunks.length === 0
  ) {
    throw new Error("Gemini response did not include grounding metadata");
  }

  return metadata.groundingChunks.map((chunk, index) => {
    if (!isRecord(chunk) || !isRecord(chunk.web)) {
      throw new Error(`Gemini grounding source #${index + 1} is incomplete`);
    }

    const { uri, title } = chunk.web;
    if (
      typeof uri !== "string" ||
      !uri.trim() ||
      typeof title !== "string" ||
      !title.trim()
    ) {
      throw new Error(`Gemini grounding source #${index + 1} is incomplete`);
    }

    return { index, title: title.trim(), uri: uri.trim() };
  });
}

function publisherUrl(value: string): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      url.hostname === GOOGLE_GROUNDING_REDIRECT_HOST
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

async function resolveGroundingSource(
  reference: GroundingReference,
  fetcher: typeof fetch,
): Promise<ArticleSource> {
  const label = reference.title || `#${reference.index + 1}`;
  let response: Response;

  try {
    response = await fetcher(reference.uri, {
      redirect: "follow",
      signal: AbortSignal.timeout(SOURCE_RESOLUTION_TIMEOUT_MS),
    });
  } catch {
    throw new Error(`Gemini grounding source "${label}" could not be resolved`);
  }

  if (response.body) {
    try {
      await response.body.cancel();
    } catch {
      // The final URL is all that is needed from the publisher response.
    }
  }

  const url = publisherUrl(response.url);
  if (!url) {
    throw new Error(
      `Gemini grounding source "${label}" did not resolve to a public http(s) URL`,
    );
  }

  return { title: reference.title, url };
}

function assertCitationsWithinSources(content: string, sourceCount: number) {
  const citedIndexes = [...content.matchAll(/\[(\d+)\]/g)].map((match) =>
    Number(match[1]),
  );
  if (
    citedIndexes.length === 0 ||
    citedIndexes.some((index) => index < 1 || index > sourceCount)
  ) {
    throw new Error("Article cites a source that is not listed");
  }
}

function parseGroundedDraft(
  rawText: string,
  sources: ArticleSource[],
): ArticleDraft {
  let parsed: unknown;

  try {
    parsed = JSON.parse(unwrapJsonFence(rawText));
  } catch {
    throw new Error("The writing model returned invalid JSON");
  }

  if (!isRecord(parsed)) {
    throw new Error("The writing model returned an incomplete article");
  }

  const annotations = sources.map((source) => ({
    type: "url_citation",
    url_citation: source,
  }));
  const draft = parseArticleDraft(
    JSON.stringify({ ...parsed, sources }),
    annotations,
  );

  assertCitationsWithinSources(draft.content, draft.sources.length);
  return draft;
}

export async function generateGeminiArticleDraft(
  topic: string,
  options: GeminiArticleOptions,
): Promise<ArticleDraft> {
  const normalizedTopic = topic.trim();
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
            parts: [{ text: buildArticlePrompt(normalizedTopic) }],
          },
        ],
        tools: [{ google_search: {} }],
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

  const references = readGroundingChunks(candidate);
  const sources = await Promise.all(
    references.map((reference) => resolveGroundingSource(reference, fetcher)),
  );

  return parseGroundedDraft(text, sources);
}
