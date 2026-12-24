import type { ArticleDraft } from "@/lib/blog/article";
import {
  GATE_CANDIDATE_LIMIT,
  type RelevanceGateResult,
  type RelevanceSelector,
} from "@/lib/feeds/relevance";
import type { FeedItem } from "@/lib/feeds/parse";
import { generateArticleDraft as generateOpenRouterArticleDraft } from "@/lib/openrouter";
import { generateGeminiArticleDraft } from "@/lib/writers/gemini";
import {
  generateGeminiRelevanceDecision,
  generateOpenRouterRelevanceDecision,
} from "@/lib/writers/relevance";
import type { WriterInput } from "@/lib/writers/types";

type WriterProvider = "gemini" | "openrouter";

function resolveWriterProvider(): WriterProvider {
  const configured = process.env.WRITER_PROVIDER?.trim();
  if (!configured) {
    return "gemini";
  }

  if (configured === "gemini" || configured === "openrouter") {
    return configured;
  }

  throw new Error(
    `Unsupported WRITER_PROVIDER "${configured}"; expected "gemini" or "openrouter"`,
  );
}

async function generateWithGemini(input: WriterInput): Promise<ArticleDraft> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.WRITER_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error(
      "Set GEMINI_API_KEY and WRITER_MODEL before generating articles",
    );
  }
  if (!model.startsWith("gemini")) {
    throw new Error(
      'WRITER_MODEL must be a Gemini model id starting with "gemini"',
    );
  }

  return generateGeminiArticleDraft(input, { apiKey, model });
}

async function generateWithOpenRouter(
  input: WriterInput,
): Promise<ArticleDraft> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_WRITER_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before generating articles",
    );
  }

  return generateOpenRouterArticleDraft(input, { apiKey, model });
}

export async function generateArticleDraft(
  input: WriterInput,
): Promise<ArticleDraft> {
  const provider = resolveWriterProvider();
  if (provider === "gemini") {
    return generateWithGemini(input);
  }

  return generateWithOpenRouter(input);
}

async function selectWithGemini(
  candidates: FeedItem[],
): Promise<RelevanceGateResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.WRITER_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error(
      "Set GEMINI_API_KEY and WRITER_MODEL before selecting articles",
    );
  }
  if (!model.startsWith("gemini")) {
    throw new Error(
      'WRITER_MODEL must be a Gemini model id starting with "gemini"',
    );
  }

  const decision = await generateGeminiRelevanceDecision(candidates, {
    apiKey,
    model,
  });
  return {
    choices: decision.choices.map((index) => candidates[index]!),
    reason: decision.reason,
  };
}

async function selectWithOpenRouter(
  candidates: FeedItem[],
): Promise<RelevanceGateResult> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_WRITER_MODEL?.trim();

  if (!apiKey || !model) {
    throw new Error(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before selecting articles",
    );
  }

  const decision = await generateOpenRouterRelevanceDecision(candidates, {
    apiKey,
    model,
  });
  return {
    choices: decision.choices.map((index) => candidates[index]!),
    reason: decision.reason,
  };
}

export const selectRelevantCandidates: RelevanceSelector = async (
  candidates,
) => {
  const provider = resolveWriterProvider();
  const limited = candidates.slice(0, GATE_CANDIDATE_LIMIT);

  if (provider === "gemini") {
    return selectWithGemini(limited);
  }

  return selectWithOpenRouter(limited);
};
