import Link from "next/link";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import styles from "../blog.module.css";
import Tag from "@/components/ui/Tag";
import Heading from "@/components/ui/Heading";

export default function Loading() {
  return (
    <section aria-labelledby="search-title">
      <div className="section-title center-align">
        <Tag>Semantic search</Tag>
        <Heading>Find the idea you have in mind.</Heading>
      </div>
      <p className={styles.intro}>
        Search by topic or concept. Results are matched by meaning across
        published articles.
      </p>
      <div className={styles.search}>
        <BlogSearchForm />
      </div>
      <ArticleListSkeleton count={5} label="Loading search…" showRelevance />
      <Link className={styles.backLink} href="/blog">
        Back to all articles
      </Link>
    </section>
  );
}
