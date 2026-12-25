export type ProjectLink = {
  label: string;
  href: string;
};

export type ProjectImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
};

export type Project = {
  id: string;
  name: string;
  whatItIs: string;
  hardPart: string;
  stack: readonly string[];
  links: readonly ProjectLink[];
  image?: ProjectImage;
};

export const projects: readonly Project[] = [
  {
    id: "rag",
    name: "Egyptian Legislation RAG",
    whatItIs:
      "An Arabic legal assistant that answers from 802 article-level chunks across three Egyptian laws and cites the law, article and page behind every answer.",
    hardPart:
      "The model does not reliably emit citation markers. Every marker is resolved against the retrieved chunks, unresolvable ones are dropped and the answer is flagged as degraded, and an answer whose markers all fail to resolve is replaced with a refusal.",
    stack: [
      "Next.js",
      "TypeScript",
      "Postgres with pgvector",
      "Prisma",
      "Cloudflare Workers AI embeddings",
      "Gemini",
    ],
    links: [
      {
        label: "Live site",
        href: "https://egyptian-legislation-rag.vercel.app/",
      },
      {
        label: "Source on GitHub",
        href: "https://github.com/I-Maged/egyptian-legislation-RAG-v3",
      },
    ],
    image: {
      src: "/projects/rag/answer-citations.png",
      alt: "Arabic chat answer about notice periods for ending an employment contract, with inline citation markers and a sources list naming Law 14 of 2025, articles 154, 156 and 173 and their page numbers.",
      width: 1731,
      height: 1190,
      caption:
        "An answer with inline citation markers and sources that name the law, article and page.",
    },
  },
  {
    id: "blog-pipeline",
    name: "Daily writing pipeline",
    whatItIs:
      "Every article on this site is chosen, read and written by a pipeline I built and run.",
    hardPart:
      "Choosing a story that fits a developer beat instead of whatever is newest. Then writing only from the extracted text with the source attached by code, never by the model.",
    stack: [
      "Next.js",
      "Postgres",
      "Prisma",
      "RSS and readability extraction",
      "Cloudflare embeddings",
      "Gemini",
    ],
    links: [{ label: "Read the blog", href: "/blog" }],
  },
  {
    id: "site",
    name: "This portfolio",
    whatItIs:
      "Next.js App Router with server components, a Postgres-backed blog with semantic search, and a design system built from scratch.",
    hardPart:
      "The site mixes server-rendered pages, streamed loading states and small client interactions, all styled by hand. The design system had to stay consistent across each of those cases without a component library to enforce it.",
    stack: [
      "Next.js App Router",
      "React Server Components",
      "TypeScript",
      "Postgres",
      "Prisma",
      "pgvector",
    ],
    links: [
      {
        label: "Source on GitHub",
        href: "https://github.com/I-Maged/personal-portfolio",
      },
    ],
  },
];

export function projectHref(id: string): string {
  return `/projects#${id}`;
}
