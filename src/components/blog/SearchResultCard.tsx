import { formatSimilarityScore, getRelevanceLabel } from "@/lib/blog/relevance";
import ArticleCard from "./ArticleCard";
import styles from "./SearchResultCard.module.css";

type SearchResultCardProps = {
  article: {
    slug: string;
    title: string;
    summary: string;
    published_at: Date;
    similarity: number | null;
  };
};

export default function SearchResultCard({ article }: SearchResultCardProps) {
  const score = formatSimilarityScore(article.similarity);

  return (
    <div className={styles.result}>
      <ArticleCard
        article={{
          slug: article.slug,
          title: article.title,
          summary: article.summary,
          publishedAt: article.published_at,
        }}
      />
      <p className={styles.relevance}>
        <span>{getRelevanceLabel(article.similarity)}</span>
        <span className={styles.score} aria-label={`Similarity ${score}`}>
          · {score}
        </span>
      </p>
    </div>
  );
}
