import type { Metadata } from "next";
import { Suspense } from "react";
import BackToBlogLink from "@/components/blog/BackToBlogLink";
import { SEARCH_PAGE } from "@/components/blog/blogCopy";
import BlogPageShell from "@/components/blog/BlogPageShell";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import SearchNotice from "@/components/blog/SearchNotice";
import SearchPageSkeleton from "@/components/blog/SearchPageSkeleton";
import SearchResults, {
  SearchEmptyState,
} from "@/components/blog/SearchResults";
import { searchPublishedArticles } from "@/lib/blog/data";
import {
  MAX_SEARCH_QUERY_LENGTH,
  normalizeSearchQuery,
} from "@/lib/blog/search-query";
import { pageMetadata } from "@/lib/site";

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export function generateMetadata(): Metadata {
  return {
    ...pageMetadata({
      path: "/blog/search",
      title: "Search the Tech Journal | Maged Hanafy",
      description:
        "Find technology articles by meaning, not just exact keywords.",
    }),
    robots: { index: false, follow: true },
  };
}

export default function BlogSearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <BlogSearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BlogSearchContent({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = normalizeSearchQuery(params.q);
  const overLimit = query.length > MAX_SEARCH_QUERY_LENGTH;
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
    <BlogPageShell
      id="search-title"
      tag={SEARCH_PAGE.tag}
      title={SEARCH_PAGE.title}
      intro={SEARCH_PAGE.intro}
      searchForm={<BlogSearchForm initialQuery={query} />}
    >
      {overLimit ? (
        <SearchNotice>
          Please keep your search under {MAX_SEARCH_QUERY_LENGTH} characters.
        </SearchNotice>
      ) : null}
      {searchFailed ? (
        <SearchNotice>
          Search is temporarily unavailable. Please try again shortly.
        </SearchNotice>
      ) : null}
      {query && !overLimit && !searchFailed ? (
        results.length > 0 ? (
          <SearchResults results={results} query={query} />
        ) : (
          <SearchEmptyState />
        )
      ) : null}
      <BackToBlogLink />
    </BlogPageShell>
  );
}
