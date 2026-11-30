export type ArticleSource = {
  title: string;
  url: string;
};

export type ArticleDraft = {
  title: string;
  summary: string;
  content: string;
  sources: ArticleSource[];
};

type UrlCitation = {
  type?: unknown;
  url_citation?: {
    title?: unknown;
    url?: unknown;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function parseArticleDraft(
  rawContent: string | null | undefined,
  annotations: unknown,
): ArticleDraft {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawContent ?? "");
  } catch {
    throw new Error("The writing model returned invalid JSON");
  }

  if (!isRecord(parsed)) {
    throw new Error("The writing model returned an incomplete article");
  }

  const title =
    typeof parsed.title === "string" ? parsed.title.trim() : "";
  const summary =
    typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const content =
    typeof parsed.content === "string" ? parsed.content.trim() : "";
  const rawSources = Array.isArray(parsed.sources) ? parsed.sources : [];

  if (
    !title ||
    title.length > 180 ||
    !summary ||
    summary.length > 500 ||
    !content ||
    rawSources.length === 0 ||
    rawSources.length > 8
  ) {
    throw new Error("The writing model returned an incomplete article");
  }

  const verifiedCitations = new Set<string>();
  if (Array.isArray(annotations)) {
    for (const annotation of annotations as UrlCitation[]) {
      if (annotation?.type !== "url_citation") {
        continue;
      }

      const url = safeHttpUrl(annotation.url_citation?.url);
      if (url) {
        verifiedCitations.add(url);
      }
    }
  }

  const sources: ArticleSource[] = [];
  const seenUrls = new Set<string>();

  for (const source of rawSources) {
    if (!isRecord(source)) {
      throw new Error("The writing model returned an incomplete article");
    }

    const url = safeHttpUrl(source.url);
    const sourceTitle =
      typeof source.title === "string" ? source.title.trim() : "";

    if (!url || !sourceTitle || sourceTitle.length > 300) {
      throw new Error("The writing model returned an incomplete article");
    }

    if (!verifiedCitations.has(url)) {
      throw new Error(
        "Article contains a source that was not returned by web search",
      );
    }

    if (seenUrls.has(url)) {
      throw new Error("The writing model returned duplicate sources");
    }

    sources.push({ title: sourceTitle, url });
    seenUrls.add(url);
  }

  if (sources.length === 0) {
    throw new Error("The writing model returned an incomplete article");
  }

  const citedIndexes = [...content.matchAll(/\[(\d+)\]/g)].map((match) =>
    Number(match[1]),
  );
  if (
    citedIndexes.length === 0 ||
    citedIndexes.some((index) => index < 1 || index > sources.length)
  ) {
    throw new Error("Article cites a source that is not listed");
  }

  return { title, summary, content, sources };
}
