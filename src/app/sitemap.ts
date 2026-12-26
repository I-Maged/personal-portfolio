import type { MetadataRoute } from "next";
import { listPublishedArticleSitemapEntries } from "@/lib/blog/data";
import { resolveSiteUrl } from "@/lib/site";

const STATIC_PATHS = ["/", "/projects", "/blog", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = resolveSiteUrl();
  const publishedArticles = await listPublishedArticleSitemapEntries();

  return [
    ...STATIC_PATHS.map((path) => ({
      url: new URL(path, siteUrl).toString(),
    })),
    ...publishedArticles.map((article) => ({
      url: new URL(`/blog/${article.slug}`, siteUrl).toString(),
      ...(article.publishedAt ? { lastModified: article.publishedAt } : {}),
    })),
  ];
}
