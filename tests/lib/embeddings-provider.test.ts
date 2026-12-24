import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_CLOUDFLARE_EMBEDDING_MODEL,
  embedText,
} from "@/lib/embeddings/provider";

const ENV_KEYS = [
  "EMBEDDING_PROVIDER",
  "EMBEDDING_MODEL",
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_API_TOKEN",
  "OPENROUTER_API_KEY",
  "OPENROUTER_EMBEDDING_MODEL",
] as const;

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

function makeVector(length: number, seed = 0.1): number[] {
  return Array.from({ length }, (_, index) =>
    index % 2 === 0 ? seed + index / 10_000 : -(seed + index / 10_000),
  );
}

function cloudflareResponse(vector: number[], success = true) {
  return Response.json({
    success,
    errors: success ? [] : [{ code: 5006, message: "Invalid token" }],
    result: {
      data: [vector],
      shape: [1, vector.length],
      pooling: "cls",
    },
  });
}

function setCloudflareEnv() {
  process.env.CLOUDFLARE_ACCOUNT_ID = "account-1";
  process.env.CLOUDFLARE_API_TOKEN = "cf-token";
}

describe("embedText", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) {
      delete process.env[key];
    }
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const key of ENV_KEYS) {
      const value = originalEnv[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it("defaults to Cloudflare Workers AI with the bge-m3 model", async () => {
    setCloudflareEnv();
    const vector = makeVector(1024);
    const fetcher = vi.fn().mockResolvedValue(cloudflareResponse(vector));
    vi.stubGlobal("fetch", fetcher);

    const result = await embedText("  runtime updates  ");

    expect(result).toEqual({
      embedding: vector,
      model: DEFAULT_CLOUDFLARE_EMBEDDING_MODEL,
    });
    expect(result.embedding).toHaveLength(1024);
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe(
      "https://api.cloudflare.com/client/v4/accounts/account-1/ai/run/@cf/baai/bge-m3",
    );
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer cf-token");
    expect(JSON.parse(init.body)).toEqual({ text: ["runtime updates"] });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("uses EMBEDDING_MODEL for Cloudflare and ignores the OpenRouter model", async () => {
    setCloudflareEnv();
    process.env.EMBEDDING_MODEL = "@cf/custom/embedding-model";
    process.env.OPENROUTER_EMBEDDING_MODEL = "openrouter/model";
    const fetcher = vi
      .fn()
      .mockResolvedValue(cloudflareResponse(makeVector(1024)));
    vi.stubGlobal("fetch", fetcher);

    const result = await embedText("text");

    expect(result.model).toBe("@cf/custom/embedding-model");
    expect(fetcher.mock.calls[0]![0]).toBe(
      "https://api.cloudflare.com/client/v4/accounts/account-1/ai/run/@cf/custom/embedding-model",
    );
  });

  it("parses a 1024-length Workers AI payload", async () => {
    setCloudflareEnv();
    const vector = makeVector(1024, 0.2);
    const fetcher = vi.fn().mockResolvedValue(cloudflareResponse(vector));
    vi.stubGlobal("fetch", fetcher);

    const result = await embedText("long article text");

    expect(result.embedding).toHaveLength(1024);
    expect(result.embedding).toEqual(vector);
    expect(result.embedding.every(Number.isFinite)).toBe(true);
  });

  it("reports Cloudflare error responses", async () => {
    setCloudflareEnv();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      .mockResolvedValueOnce(cloudflareResponse(makeVector(1024), false));
    vi.stubGlobal("fetch", fetcher);

    await expect(embedText("text")).rejects.toThrow(
      "Cloudflare embedding request failed (429)",
    );
    await expect(embedText("text")).rejects.toThrow(
      "Cloudflare embedding request failed: Invalid token",
    );
  });

  it("rejects malformed Cloudflare payloads", async () => {
    setCloudflareEnv();
    const payloads = [
      new Response("not json"),
      Response.json({}),
      Response.json({ success: true }),
      Response.json({ success: true, result: {} }),
      Response.json({ success: true, result: { data: [] } }),
      Response.json({ success: true, result: { data: [[]] } }),
      Response.json({ success: true, result: { data: [[0.1, "bad"]] } }),
      Response.json({
        success: true,
        result: { data: [[0.1, Number.NaN]] },
      }),
    ];

    for (const response of payloads) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
      await expect(embedText("text")).rejects.toThrow(
        /malformed JSON|invalid embedding/,
      );
    }
  });

  it("requires Cloudflare credentials without making a request", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(embedText("text")).rejects.toThrow(
      "Cloudflare embedding configuration is incomplete",
    );
    process.env.CLOUDFLARE_ACCOUNT_ID = "account-1";
    await expect(embedText("text")).rejects.toThrow(
      "Cloudflare embedding configuration is incomplete",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("uses the OpenRouter fallback when explicitly selected", async () => {
    process.env.EMBEDDING_PROVIDER = "openrouter";
    process.env.EMBEDDING_MODEL = "@cf/baai/bge-m3";
    process.env.OPENROUTER_API_KEY = "or-key";
    process.env.OPENROUTER_EMBEDDING_MODEL = "openrouter/fallback-model";
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        data: [{ index: 0, embedding: [0.25, -0.5] }],
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await embedText("search text");

    expect(result).toEqual({
      embedding: [0.25, -0.5],
      model: "openrouter/fallback-model",
    });
    expect(fetcher.mock.calls[0]![0]).toBe(
      "https://openrouter.ai/api/v1/embeddings",
    );
    expect(JSON.parse(fetcher.mock.calls[0]![1].body)).toEqual({
      model: "openrouter/fallback-model",
      input: "search text",
      encoding_format: "float",
    });
  });

  it("ignores EMBEDDING_MODEL when using the OpenRouter fallback", async () => {
    process.env.EMBEDDING_PROVIDER = "openrouter";
    process.env.EMBEDDING_MODEL = "@cf/baai/bge-m3";
    process.env.OPENROUTER_API_KEY = "or-key";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(embedText("search text")).rejects.toThrow(
      "OpenRouter embedding fallback requires OPENROUTER_API_KEY and OPENROUTER_EMBEDDING_MODEL",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects unknown providers and empty text", async () => {
    setCloudflareEnv();
    process.env.EMBEDDING_PROVIDER = "other";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(embedText("text")).rejects.toThrow(
      'Unsupported EMBEDDING_PROVIDER "other"',
    );
    delete process.env.EMBEDDING_PROVIDER;
    await expect(embedText("   ")).rejects.toThrow(
      "Embedding text is required",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
