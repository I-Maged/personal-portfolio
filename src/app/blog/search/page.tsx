import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import { searchPublishedArticles } from "@/lib/blog/data";
import styles from "../blog.module.css";

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export const metadata: Metadata = {
  title: "Search the Tech Journal | Maged Hanafy",
  description: "Find technology articles by meaning, not just exact keywords.",
};

export default function BlogSearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<SearchPageFallback />}>
      <BlogSearchContent searchParams={searchParams} />
    </Suspense>
  );
}

function SearchPageFallback() {
  return (
    <section className={styles.page} aria-labelledby="search-title">
      <p className={styles.eyebrow}>Semantic search</p>
      <h1 className={styles.heading} id="search-title">
        Find the idea you have in mind.
      </h1>
      <p className={styles.intro}>
        Search by topic or concept. Results are matched by meaning across
        published articles.
      </p>
      <div className={styles.search}>
        <BlogSearchForm />
      </div>
      <p className={styles.intro} aria-live="polite">
        Loading search…
      </p>
    </section>
  );
}

async function BlogSearchContent({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const overLimit = query.length > 300;
  const results =
    query && !overLimit ? await searchPublishedArticles(query) : [];

  return (
    <section className={styles.page} aria-labelledby="search-title">
      <p className={styles.eyebrow}>Semantic search</p>
      <h1 className={styles.heading} id="search-title">
        Find the idea you have in mind.
      </h1>
      <p className={styles.intro}>
        Search by topic or concept. Results are matched by meaning across
        published articles.
      </p>
      <div className={styles.search}>
        <BlogSearchForm initialQuery={query} />
      </div>
      {overLimit ? (
        <p className={styles.error} role="alert">
          Please keep your search under 300 characters.
        </p>
      ) : null}
      {query && !overLimit ? (
        results.length > 0 ? (
          <>
            <p className={styles.intro} aria-live="polite">
              {results.length} {results.length === 1 ? "article" : "articles"}{" "}
              matching “{query}”
            </p>
            <div className={styles.articleGrid}>
              {results.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={{
                    slug: article.slug,
                    title: article.title,
                    summary: article.summary,
                    publishedAt: article.published_at,
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <div className={styles.emptyState} aria-live="polite">
            <h2>No close matches yet.</h2>
            <p>
              Try a broader topic or different phrasing. Only published articles
              are included in search.
            </p>
          </div>
        )
      ) : null}
      <Link className={styles.backLink} href="/blog">
        Back to all articles
      </Link>
    </section>
  );
}
