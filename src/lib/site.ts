export const SITE_NAME = "Maged Hanafy";
export const ROLE_TITLE = "Full-Stack Developer";
export const SITE_TITLE = `${SITE_NAME} | ${ROLE_TITLE}`;
export const SITE_DESCRIPTION =
  "Full-stack developer in Cairo. React, Next.js, TypeScript and Node. I built an Arabic legal assistant that answers with the exact article and page it cites.";
export const SITE_OG_SENTENCE =
  "I build web apps end to end, including an Arabic legal assistant that cites the law, the article and the page.";
export const DEFAULT_SITE_URL = "http://localhost:3000";

export function resolveSiteUrl(value = process.env.NEXT_PUBLIC_SITE_URL): URL {
  const configured = value?.trim();
  return new URL(configured || DEFAULT_SITE_URL);
}
