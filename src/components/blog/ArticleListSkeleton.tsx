import ArticleCardSkeleton from "./ArticleCardSkeleton";
import styles from "./ArticleSkeleton.module.css";

type ArticleListSkeletonProps = {
  count?: number;
  label?: string;
  showRelevance?: boolean;
};

export default function ArticleListSkeleton({
  count = 4,
  label = "Loading articles…",
  showRelevance = false,
}: ArticleListSkeletonProps) {
  return (
    <div
      className={styles.grid}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className={styles.srOnly}>{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <div className={styles.item} key={index}>
          <ArticleCardSkeleton />
          {showRelevance ? (
            <span
              className={`${styles.bar} ${styles.relevanceBar}`}
              aria-hidden="true"
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
