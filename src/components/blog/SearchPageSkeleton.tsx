import { SEARCH_RESULT_LIMIT } from "@/lib/blog/search-query";
import ArticleListSkeleton from "./ArticleListSkeleton";
import BackToBlogLink from "./BackToBlogLink";
import { SEARCH_PAGE } from "./blogCopy";
import BlogPageShell from "./BlogPageShell";
import BlogSearchForm from "./BlogSearchForm";

export default function SearchPageSkeleton() {
  return (
    <BlogPageShell
      id="search-title"
      tag={SEARCH_PAGE.tag}
      title={SEARCH_PAGE.title}
      intro={SEARCH_PAGE.intro}
      searchForm={<BlogSearchForm />}
    >
      <ArticleListSkeleton
        count={SEARCH_RESULT_LIMIT}
        label="Loading search…"
        showRelevance
      />
      <BackToBlogLink />
    </BlogPageShell>
  );
}
