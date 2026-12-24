import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { FeedSource } from "@/lib/feeds/sources";

export type FeedItem = {
  title: string;
  url: string;
  summary: string;
  publishedAt: Date;
  feedName: string;
};

type XmlRecord = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  trimValues: true,
  removeNSPrefix: true,
});

function isRecord(value: unknown): value is XmlRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (value === undefined || value === null) {
    return [];
  }
  return [value];
}

function textOf(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (isRecord(value)) {
    if ("#text" in value) {
      return textOf(value["#text"]);
    }
    if ("@_href" in value) {
      return textOf(value["@_href"]);
    }
  }
  return "";
}

function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveHttpUrl(value: string, baseUrl: string): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value, baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function parseDate(value: string): Date | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildItem(
  fields: {
    title: unknown;
    link: unknown;
    summary: unknown;
    date: unknown;
  },
  source: FeedSource,
): FeedItem | null {
  const title = textOf(fields.title).replace(/\s+/g, " ").trim();
  const url = resolveHttpUrl(textOf(fields.link), source.url);
  const publishedAt = parseDate(textOf(fields.date));

  if (!title || !url || !publishedAt) {
    return null;
  }

  return {
    title,
    url,
    summary: plainText(textOf(fields.summary)),
    publishedAt,
    feedName: source.name,
  };
}

function parseRss(root: XmlRecord, source: FeedSource): FeedItem[] {
  const rss = isRecord(root.rss) ? root.rss : null;
  if (!rss) {
    return [];
  }

  const channel = asArray(rss.channel)[0];
  if (!isRecord(channel)) {
    return [];
  }

  const items: FeedItem[] = [];
  for (const rawItem of asArray(channel.item)) {
    if (!isRecord(rawItem)) {
      continue;
    }
    const item = buildItem(
      {
        title: rawItem.title,
        link: rawItem.link ?? rawItem.guid,
        summary: rawItem.description ?? rawItem.encoded ?? rawItem.summary,
        date: rawItem.pubDate ?? rawItem.published ?? rawItem.updated,
      },
      source,
    );
    if (item) {
      items.push(item);
    }
  }
  return items;
}

function atomLink(entry: XmlRecord, source: FeedSource): string | null {
  const links = asArray(entry.link);
  let fallback: XmlRecord | null = null;

  for (const rawLink of links) {
    if (!isRecord(rawLink)) {
      continue;
    }
    const rel = textOf(rawLink["@_rel"]);
    if (!rel || rel === "alternate") {
      return resolveHttpUrl(textOf(rawLink["@_href"] ?? rawLink), source.url);
    }
    if (!fallback) {
      fallback = rawLink;
    }
  }

  return fallback
    ? resolveHttpUrl(textOf(fallback["@_href"] ?? fallback), source.url)
    : null;
}

function parseAtom(root: XmlRecord, source: FeedSource): FeedItem[] {
  const feed = isRecord(root.feed) ? root.feed : null;
  if (!feed) {
    return [];
  }

  const items: FeedItem[] = [];
  for (const rawEntry of asArray(feed.entry)) {
    if (!isRecord(rawEntry)) {
      continue;
    }
    const item = buildItem(
      {
        title: rawEntry.title,
        link: atomLink(rawEntry, source),
        summary: rawEntry.summary ?? rawEntry.content,
        date: rawEntry.published ?? rawEntry.updated,
      },
      source,
    );
    if (item) {
      items.push(item);
    }
  }
  return items;
}

export function parseFeed(xml: string, source: FeedSource): FeedItem[] {
  const validation = XMLValidator.validate(xml);
  if (validation !== true) {
    throw new Error(`Feed "${source.name}" contains invalid XML`);
  }

  const parsed: unknown = parser.parse(xml);
  if (!isRecord(parsed)) {
    return [];
  }

  if (isRecord(parsed.rss)) {
    return parseRss(parsed, source);
  }
  if (isRecord(parsed.feed)) {
    return parseAtom(parsed, source);
  }
  if (isRecord(parsed["rdf:RDF"]) || isRecord(parsed.RDF)) {
    const rdf = isRecord(parsed.RDF) ? parsed.RDF : parsed["rdf:RDF"];
    if (isRecord(rdf)) {
      return parseRss({ rss: { channel: rdf } }, source);
    }
  }
  return [];
}
