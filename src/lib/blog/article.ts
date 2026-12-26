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

const MAX_TITLE_LENGTH = 90;
const TRAILING_PUNCTUATION = /[\s,.;:!?…\-–—]+$/u;
const TRAILING_WORD = /(?:^|\s)([A-Za-z]+)$/;
const DANGLING_CONNECTORS = new Set([
  "a",
  "about",
  "after",
  "against",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "before",
  "between",
  "but",
  "by",
  "during",
  "for",
  "from",
  "in",
  "into",
  "is",
  "nor",
  "of",
  "on",
  "or",
  "over",
  "so",
  "than",
  "that",
  "the",
  "through",
  "to",
  "under",
  "with",
  "without",
  "yet",
]);

function shortenTitle(title: string): string {
  if (title.length <= MAX_TITLE_LENGTH) {
    return title;
  }

  const boundary = title.lastIndexOf(" ", MAX_TITLE_LENGTH);
  let candidate =
    boundary > 0 ? title.slice(0, boundary) : title.slice(0, MAX_TITLE_LENGTH);

  while (true) {
    const trimmed = candidate.replace(TRAILING_PUNCTUATION, "").trimEnd();
    const lastWord = TRAILING_WORD.exec(trimmed);
    if (!lastWord || !DANGLING_CONNECTORS.has(lastWord[1].toLowerCase())) {
      return trimmed;
    }
    candidate = trimmed.slice(0, trimmed.length - lastWord[1].length);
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

  const rawTitle = typeof parsed.title === "string" ? parsed.title.trim() : "";
  const title = shortenTitle(rawTitle);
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
