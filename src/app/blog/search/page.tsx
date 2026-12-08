import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import { searchPublishedArticles } from "@/lib/blog/data";
import { formatSimilarityScore, getRelevanceLabel } from "@/lib/blog/relevance";
import styles from "../blog.module.css";
import Tag from "@/components/ui/Tag";
import Heading from "@/components/ui/Heading";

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
    <section aria-labelledby="search-title">
      <div className="section-title center-align">
        <Tag>Semantic search</Tag>
        <Heading>Find the idea you have in mind.</Heading>
      </div>
      <p className={styles.intro}>
        Search by topic or concept. Results are matched by meaning across
        published articles.
      </p>
      <div className={styles.search}>
        <BlogSearchForm />
      </div>
      <ArticleListSkeleton count={5} label="Loading search…" showRelevance />
    </section>
  );
}

async function BlogSearchContent({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const overLimit = query.length > 300;
  let results: Awaited<ReturnType<typeof searchPublishedArticles>> = [];
  let searchFailed = false;

  if (query && !overLimit) {
    try {
      results = await searchPublishedArticles(query);
    } catch {
      searchFailed = true;
    }
  }

  return (
    <section aria-labelledby="search-title">
      <div className="section-title center-align">
        <Tag>Semantic search</Tag>
        <Heading>Find the idea you have in mind.</Heading>
      </div>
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
      {searchFailed ? (
        <p className={styles.error} role="alert">
          Search is temporarily unavailable. Please try again shortly.
        </p>
      ) : null}
      {query && !overLimit && !searchFailed ? (
        results.length > 0 ? (
          <>
            <p className={styles.intro} aria-live="polite">
              {results.length} {results.length === 1 ? "article" : "articles"}{" "}
              matching “{query}”
            </p>
            <div className={styles.articleGrid}>
              {results.map((article) => (
                <div className={styles.result} key={article.id}>
                  <ArticleCard
                    article={{
                      slug: article.slug,
                      title: article.title,
                      summary: article.summary,
                      publishedAt: article.published_at,
                    }}
                  />
                  <p className={styles.relevance}>
                    <span>{getRelevanceLabel(article.similarity)}</span>
                    <span
                      className={styles.score}
                      aria-label={`Similarity ${formatSimilarityScore(article.similarity)}`}
                    >
                      · {formatSimilarityScore(article.similarity)}
                    </span>
                  </p>
                </div>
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
