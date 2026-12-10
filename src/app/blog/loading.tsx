import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import { BLOG_PAGE } from "@/components/blog/blogCopy";
import BlogPageShell from "@/components/blog/BlogPageShell";
import BlogSearchForm from "@/components/blog/BlogSearchForm";

export default function Loading() {
  return (
    <BlogPageShell
      id="blog-title"
      tag={BLOG_PAGE.tag}
      title={BLOG_PAGE.title}
      intro={BLOG_PAGE.intro}
      searchForm={<BlogSearchForm />}
    >
      <ArticleListSkeleton label="Loading articles…" />
    </BlogPageShell>
  );
}
