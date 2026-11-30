import Link from "next/link";
import styles from "./ArticleCard.module.css";

type ArticleCardProps = {
  article: {
    slug: string;
    title: string;
    summary: string;
    publishedAt: Date | null;
    sourceCount?: number;
  };
};

export default function ArticleCard({ article }: ArticleCardProps) {
  const publishedAt = article.publishedAt;
  const sourceLabel =
    article.sourceCount === undefined
      ? null
      : `${article.sourceCount} ${
          article.sourceCount === 1 ? "source" : "sources"
        }`;

  return (
    <article className={styles.card}>
      <div className={styles.meta}>
        {publishedAt ? (
          <time dateTime={publishedAt.toISOString()}>
            {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
              publishedAt,
            )}
          </time>
        ) : (
          <span>Recently published</span>
        )}
        {sourceLabel ? <span>{sourceLabel}</span> : null}
      </div>
      <h2 className={styles.title}>
        <Link href={`/blog/${article.slug}`}>{article.title}</Link>
      </h2>
      <p className={styles.summary}>{article.summary}</p>
      <Link
        className={styles.readLink}
        href={`/blog/${article.slug}`}
        aria-label={`Read ${article.title}`}
      >
        Read article <span aria-hidden="true">↗</span>
      </Link>
    </article>
  );
}
