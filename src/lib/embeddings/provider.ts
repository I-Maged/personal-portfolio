import { generateEmbedding } from "@/lib/openrouter";

export const DEFAULT_CLOUDFLARE_EMBEDDING_MODEL = "@cf/baai/bge-m3";

export type EmbeddingProvider = "cloudflare" | "openrouter";

export type EmbeddingResult = {
  embedding: number[];
  model: string;
};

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
    throw new Error(`${provider} returned malformed JSON`);
  }
}

function readFiniteVector(value: unknown): number[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every((entry) => typeof entry === "number" && Number.isFinite(entry))
  ) {
    return null;
  }

  return value;
}

function describeCloudflareErrors(errors: unknown): string {
  if (!Array.isArray(errors)) {
    return "";
  }

  const messages = errors
    .map((error) =>
      isRecord(error) && typeof error.message === "string"
        ? error.message.trim()
        : "",
    )
    .filter((message) => message.length > 0);

  if (messages.length === 0) {
    return "";
  }

  return `: ${messages.join("; ").slice(0, 500)}`;
}

function resolveProvider(): EmbeddingProvider {
  const configured = process.env.EMBEDDING_PROVIDER?.trim();
  if (!configured) {
    return "cloudflare";
  }

  if (configured === "cloudflare" || configured === "openrouter") {
    return configured;
  }

  throw new Error(
    `Unsupported EMBEDDING_PROVIDER "${configured}"; expected "cloudflare" or "openrouter"`,
  );
}

async function embedWithCloudflare(text: string): Promise<EmbeddingResult> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const model =
    process.env.EMBEDDING_MODEL?.trim() || DEFAULT_CLOUDFLARE_EMBEDDING_MODEL;

  if (!accountId || !apiToken) {
    throw new Error(
      "Cloudflare embedding configuration is incomplete: set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN",
    );
  }

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: [text] }),
      signal: AbortSignal.timeout(30_000),
    },
  );

  if (!response.ok) {
    throw new Error(`Cloudflare embedding request failed (${response.status})`);
  }

  const body = await readJson(response, "Cloudflare");
  if (!isRecord(body) || body.success === false) {
    throw new Error(
      `Cloudflare embedding request failed${describeCloudflareErrors(
        isRecord(body) ? body.errors : undefined,
      )}`,
    );
  }

  const result = body.result;
  if (!isRecord(result) || !Array.isArray(result.data)) {
    throw new Error("Cloudflare returned an invalid embedding");
  }

  const embedding = readFiniteVector(result.data[0]);
  if (!embedding) {
    throw new Error("Cloudflare returned an invalid embedding");
  }

  return { embedding, model };
}

async function embedWithOpenRouter(text: string): Promise<EmbeddingResult> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_EMBEDDING_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error(
      "OpenRouter embedding fallback requires OPENROUTER_API_KEY and OPENROUTER_EMBEDDING_MODEL",
    );
  }

  const embedding = await generateEmbedding(text, { apiKey, model });
  return { embedding, model };
}

export async function embedText(text: string): Promise<EmbeddingResult> {
  const normalizedText = text.trim();
  if (!normalizedText) {
    throw new Error("Embedding text is required");
  }

  const provider = resolveProvider();
  if (provider === "cloudflare") {
    return embedWithCloudflare(normalizedText);
  }

  return embedWithOpenRouter(normalizedText);
}
