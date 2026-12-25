import { Suspense } from "react";
import ArticleCard from "@/components/blog/ArticleCard";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import ArticlePagination from "@/components/blog/ArticlePagination";
import { BLOG_PAGE } from "@/components/blog/blogCopy";
import BlogPageShell from "@/components/blog/BlogPageShell";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import {
  countPublishedArticles,
  listPublishedArticles,
  PAGE_SIZE,
} from "@/lib/blog/data";
import {
  clampPage,
  getPageCount,
  parseBlogPageParam,
} from "@/lib/blog/pagination";
import { pageMetadata } from "@/lib/site";
import styles from "./blog.module.css";

type BlogPageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: BlogPageProps) {
  const { page } = await searchParams;
  const total = await countPublishedArticles();
  const pageCount = getPageCount(total, PAGE_SIZE);
  const currentPage = clampPage(parseBlogPageParam(page), pageCount);
  const path = currentPage === 1 ? "/blog" : `/blog?page=${currentPage}`;

  return pageMetadata({
    path,
    title: "Tech Journal | Maged Hanafy",
    description:
      "Short, source-backed technology articles for developers, published daily.",
  });
}

export default function BlogPage({ searchParams }: BlogPageProps) {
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
        <PublishedArticles searchParams={searchParams} />
      </Suspense>
    </BlogPageShell>
  );
}

async function PublishedArticles({ searchParams }: BlogPageProps) {
  const { page } = await searchParams;
  const requestedPage = Math.max(1, parseBlogPageParam(page));
  const { articles, total, pageCount } = await listPublishedArticles({
    page: requestedPage,
    pageSize: PAGE_SIZE,
  });

  if (total === 0) {
    return (
      <div className={styles.emptyState}>
        <h2>The next edition is in the works.</h2>
        <p>
          New technology stories are researched daily and reviewed before they
          appear here. Check back soon.
        </p>
      </div>
    );
  }

  const currentPage = clampPage(requestedPage, pageCount);

  return (
    <>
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
      <ArticlePagination currentPage={currentPage} pageCount={pageCount} />
    </>
  );
}
