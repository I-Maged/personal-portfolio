import styles from "./ArticleSkeleton.module.css";

export default function ArticleCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.meta}>
        <span className={`${styles.bar} ${styles.metaBar}`} />
        <span className={`${styles.bar} ${styles.metaBarShort}`} />
      </div>
      <div className={styles.title}>
        <span className={`${styles.bar} ${styles.titleBar}`} />
        <span className={`${styles.bar} ${styles.titleBarShort}`} />
      </div>
      <div className={styles.summary}>
        <span className={`${styles.bar} ${styles.summaryBar}`} />
        <span className={`${styles.bar} ${styles.summaryBar}`} />
        <span className={`${styles.bar} ${styles.summaryBarShort}`} />
      </div>
      <span className={`${styles.bar} ${styles.linkBar}`} />
    </div>
  );
}
