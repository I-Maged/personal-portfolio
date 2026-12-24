import type { ArticleDraft } from "@/lib/blog/article";
import { generateArticleDraft as generateOpenRouterArticleDraft } from "@/lib/openrouter";
import { generateGeminiArticleDraft } from "@/lib/writers/gemini";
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
