import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getPublishedArticle } from "@/lib/blog/data";
import styles from "./article.module.css";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) {
    return { title: "Article not found | Tech Journal" };
  }
  return {
    title: `${article.title} | Tech Journal`,
    description: article.summary,
  };
}

export default function ArticlePage({ params }: ArticlePageProps) {
  return (
    <>
      <Suspense fallback={<p className={styles.page}>Loading article…</p>}>
        <ArticlePageContent params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <RequestMetadataMarker />
      </Suspense>
    </>
  );
}

async function RequestMetadataMarker() {
  await connection();
  return null;
}

async function ArticlePageContent({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) {
    notFound();
  }

  const publishedAt = article.publishedAt ?? article.createdAt;

  return (
    <article className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/blog">Tech Journal</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{article.title}</span>
      </nav>
      <p className={styles.meta}>
        <time dateTime={publishedAt.toISOString()}>
          {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
            publishedAt,
          )}
        </time>
      </p>
      <h1 className={styles.title}>{article.title}</h1>
      <p className={styles.summary}>{article.summary}</p>
      <div className={styles.content}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {article.content}
        </ReactMarkdown>
      </div>
      {article.sources.length > 0 ? (
        <section className={styles.sources} aria-labelledby="sources-heading">
          <h2 id="sources-heading">Sources</h2>
          <ol>
            {article.sources.map((source) => (
              <li key={source.id}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.title}
                </a>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </article>
  );
}
