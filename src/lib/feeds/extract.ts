import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export const MAX_EXTRACTED_TEXT_LENGTH = 12_000;
export const MIN_EXTRACTED_TEXT_LENGTH = 500;
const ARTICLE_FETCH_TIMEOUT_MS = 15_000;
const MAX_HTML_RESPONSE_LENGTH = 2_000_000;

export type ExtractionFailureReason =
  | "fetch_failed"
  | "http_error"
  | "not_html"
  | "extraction_failed"
  | "too_short";

export class SourceExtractionError extends Error {
  readonly reason: ExtractionFailureReason;

  constructor(reason: ExtractionFailureReason, message: string) {
    super(message);
    this.name = "SourceExtractionError";
    this.reason = reason;
  }
}

type ExtractOptions = {
  fetcher?: typeof fetch;
};

export async function extractReadableText(
  url: string,
  options: ExtractOptions = {},
): Promise<string> {
  const fetcher = options.fetcher ?? fetch;
  let response: Response;

  try {
    response = await fetcher(url, {
      redirect: "follow",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent":
          "PortfolioBlogCollector/1.0 (+https://github.com/I-Maged/portfolio)",
      },
      signal: AbortSignal.timeout(ARTICLE_FETCH_TIMEOUT_MS),
    });
  } catch {
    throw new SourceExtractionError(
      "fetch_failed",
      `Could not fetch article for extraction: ${url}`,
    );
  }

  if (!response.ok) {
    throw new SourceExtractionError(
      "http_error",
      `Article request failed (${response.status}): ${url}`,
    );
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    throw new SourceExtractionError(
      "not_html",
      `Article response is not HTML: ${url}`,
    );
  }

  let html: string;
  try {
    html = await response.text();
  } catch {
    throw new SourceExtractionError(
      "fetch_failed",
      `Could not read article response: ${url}`,
    );
  }

  if (html.length > MAX_HTML_RESPONSE_LENGTH) {
    html = html.slice(0, MAX_HTML_RESPONSE_LENGTH);
  }

  let extracted: string | null | undefined;
  try {
    const { document } = parseHTML(html);
    const article = new Readability(document).parse();
    extracted = article?.textContent;
  } catch {
    throw new SourceExtractionError(
      "extraction_failed",
      `Could not extract readable article text: ${url}`,
    );
  }

  const text = (extracted ?? "").replace(/\s+/g, " ").trim();
  if (!text) {
    throw new SourceExtractionError(
      "extraction_failed",
      `Could not extract readable article text: ${url}`,
    );
  }

  const capped = text.slice(0, MAX_EXTRACTED_TEXT_LENGTH);
  if (capped.length < MIN_EXTRACTED_TEXT_LENGTH) {
    throw new SourceExtractionError(
      "too_short",
      `Extracted article text is too short (${capped.length} characters): ${url}`,
    );
  }

  return capped;
}
