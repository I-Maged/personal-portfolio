import type { Metadata } from "next";
import { Suspense } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import { listPublishedArticles } from "@/lib/blog/data";
import Tag from "@/components/ui/Tag";
import Heading from "@/components/ui/Heading";
import styles from "./blog.module.css";

export const metadata: Metadata = {
  title: "Tech Journal | Maged Hanafy",
  description:
    "Short, source-backed technology articles for developers, published daily.",
};

export default function BlogPage() {
  return (
    <section className={styles.page} aria-labelledby="blog-title">
      <div className="section-title center-align">
        <Tag>The tech journal</Tag>
        <Heading>Ideas and updates worth your time.</Heading>
      </div>
      <p className={styles.intro}>
        Concise, research-backed notes on technology and the changes shaping how
        we build software.
      </p>
      <div className={styles.search}>
        <BlogSearchForm />
      </div>
      <Suspense
        fallback={<ArticleListSkeleton label="Loading published articles…" />}
      >
        <PublishedArticles />
      </Suspense>
    </section>
  );
}

async function PublishedArticles() {
  const articles = await listPublishedArticles();

  return articles.length > 0 ? (
    <div className={styles.articleGrid}>
      {articles.map((article) => (
        <ArticleCard
          key={article.id}
          article={{
            slug: article.slug,
            title: article.title,
            summary: article.summary,
            publishedAt: article.publishedAt,
            sourceCount: article.sources.length,
          }}
        />
      ))}
    </div>
  ) : (
    <div className={styles.emptyState}>
      <h2>The next edition is in the works.</h2>
      <p>
        New technology stories are researched daily and reviewed before they
        appear here. Check back soon.
      </p>
    </div>
  );
}
