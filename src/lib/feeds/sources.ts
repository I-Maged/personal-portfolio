export type FeedSource = {
  name: string;
  url: string;
};

export const DEFAULT_FEED_SOURCES: FeedSource[] = [
  { name: "GitHub Blog", url: "https://github.blog/feed/" },
  { name: "InfoQ", url: "https://feed.infoq.com/" },
  { name: "The New Stack", url: "https://thenewstack.io/feed/" },
  { name: "Cloudflare Blog", url: "https://blog.cloudflare.com/rss/" },
  {
    name: "Simon Willison",
    url: "https://simonwillison.net/atom/everything/",
  },
];

function validHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function resolveFeedSources(override = process.env.FEED_SOURCES) {
  if (!override || !override.trim()) {
    return DEFAULT_FEED_SOURCES;
  }

  const sources: FeedSource[] = [];
  for (const part of override.split(",")) {
    const value = part.trim();
    if (!value) {
      continue;
    }
    const url = validHttpUrl(value);
    if (!url) {
      continue;
    }
    sources.push({ name: url.hostname, url: url.toString() });
  }

  if (sources.length === 0) {
    throw new Error(
      "FEED_SOURCES must contain at least one valid http(s) feed URL",
    );
  }

  return sources;
}
