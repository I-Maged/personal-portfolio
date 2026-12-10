import type { SemanticSearchResult } from "@/lib/blog/data";
import SearchResultCard from "./SearchResultCard";
import styles from "./SearchResults.module.css";

export default function SearchResults({
  results,
  query,
}: {
  results: SemanticSearchResult[];
  query: string;
}) {
  return (
    <>
      <p className={styles.summary} aria-live="polite">
        {results.length} {results.length === 1 ? "article" : "articles"}{" "}
        matching “{query}”
      </p>
      <div className={styles.grid}>
        {results.map((article) => (
          <SearchResultCard key={article.id} article={article} />
        ))}
      </div>
    </>
  );
}

export function SearchEmptyState() {
  return (
    <div className={styles.emptyState} aria-live="polite">
      <h2>No close matches yet.</h2>
      <p>
        Try a broader topic or different phrasing. Only published articles are
        included in search.
      </p>
    </div>
  );
}
