import {
  parseArticleDraft,
  type ArticleDraft,
  type ArticleSource,
} from "@/lib/blog/article";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function unwrapJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(
    /^```(?:json)?[^\S\r\n]*(?:\r?\n)?([\s\S]*?)(?:\r?\n)?```$/i,
  );

  return (fenced ? fenced[1]! : trimmed).trim();
}

export function parseSourceGroundedDraft(
  rawText: string,
  source: ArticleSource,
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

  const sources: ArticleSource[] = [{ title: source.title, url: source.url }];
  const annotations = sources.map((entry) => ({
    type: "url_citation",
    url_citation: entry,
  }));

  return parseArticleDraft(JSON.stringify({ ...parsed, sources }), annotations);
}
