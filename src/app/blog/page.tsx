import { Suspense } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import { BLOG_PAGE } from "@/components/blog/blogCopy";
import BlogPageShell from "@/components/blog/BlogPageShell";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import { listPublishedArticles } from "@/lib/blog/data";
import { pageMetadata } from "@/lib/site";
import styles from "./blog.module.css";

export const metadata = pageMetadata({
  path: "/blog",
  title: "Tech Journal | Maged Hanafy",
  description:
    "Short, source-backed technology articles for developers, published daily.",
});

export default function BlogPage() {
  return (
    <BlogPageShell
      id="blog-title"
      tag={BLOG_PAGE.tag}
      title={BLOG_PAGE.title}
      intro={BLOG_PAGE.intro}
      searchForm={<BlogSearchForm />}
    >
      <Suspense
        fallback={<ArticleListSkeleton label="Loading published articles…" />}
      >
        <PublishedArticles />
      </Suspense>
    </BlogPageShell>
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
