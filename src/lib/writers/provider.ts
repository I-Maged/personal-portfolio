import type { ArticleDraft } from "@/lib/blog/article";
import { generateArticleDraft as generateOpenRouterArticleDraft } from "@/lib/openrouter";
import { generateGeminiArticleDraft } from "@/lib/writers/gemini";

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

async function generateWithGemini(topic: string): Promise<ArticleDraft> {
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

  return generateGeminiArticleDraft(topic, { apiKey, model });
}

async function generateWithOpenRouter(topic: string): Promise<ArticleDraft> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_WRITER_MODEL?.trim();
  const webSearchEnabled = process.env.OPENROUTER_ENABLE_WEB_SEARCH === "true";

  if (!apiKey || !model) {
    throw new Error(
      "Set OPENROUTER_API_KEY and OPENROUTER_WRITER_MODEL before generating articles",
    );
  }
  if (!webSearchEnabled) {
    throw new Error(
      "Set OPENROUTER_ENABLE_WEB_SEARCH=true to enable the billable web-search plugin",
    );
  }

  return generateOpenRouterArticleDraft(topic, {
    apiKey,
    model,
    webSearchEnabled,
  });
}

export async function generateArticleDraft(
  topic: string,
): Promise<ArticleDraft> {
  const provider = resolveWriterProvider();
  if (provider === "gemini") {
    return generateWithGemini(topic);
  }

  return generateWithOpenRouter(topic);
}
