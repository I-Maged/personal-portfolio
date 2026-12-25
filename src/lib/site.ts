import type { Metadata } from "next";

export const SITE_NAME = "Maged Hanafy";
export const ROLE_TITLE = "Full-Stack Developer";
export const SITE_TITLE = `${SITE_NAME} | ${ROLE_TITLE}`;
export const SITE_DESCRIPTION =
  "Full-stack developer in Cairo. React, Next.js, TypeScript and Node. I built an Arabic legal assistant that answers with the exact article and page it cites.";
export const SITE_OG_SENTENCE =
  "I build web apps end to end, including an Arabic legal assistant that cites the law, the article and the page.";
export const SITE_OG_IMAGE = {
  url: "/opengraph-image",
  alt: `${SITE_NAME}, ${ROLE_TITLE}. ${SITE_OG_SENTENCE}`,
  width: 1200,
  height: 630,
};
export const DEFAULT_SITE_URL = "http://localhost:3000";

export function resolveSiteUrl(
  value = process.env.NEXT_PUBLIC_SITE_URL,
  vercelProjectProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL,
): URL {
  const configured = value?.trim();
  if (configured) {
    return new URL(configured);
  }

  const productionHost = vercelProjectProductionUrl
    ?.trim()
    .replace(/^https?:\/\//i, "");
  if (productionHost) {
    return new URL(`https://${productionHost}`);
  }

  return new URL(DEFAULT_SITE_URL);
}

type PageMetadataOptions = {
  path: string;
  title?: string;
  description?: string;
};

export function pageMetadata({
  path,
  title = SITE_TITLE,
  description = SITE_DESCRIPTION,
}: PageMetadataOptions): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: SITE_NAME,
      url: path,
      images: [SITE_OG_IMAGE],
    },
  };
}
