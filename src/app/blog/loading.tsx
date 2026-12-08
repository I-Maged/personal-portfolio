import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";
import BlogSearchForm from "@/components/blog/BlogSearchForm";
import styles from "./blog.module.css";

export default function Loading() {
  return (
    <section className={styles.page} aria-labelledby="blog-title">
      <p className={styles.eyebrow}>The tech journal</p>
      <h1 className={styles.heading} id="blog-title">
        Ideas and updates worth your time.
      </h1>
      <p className={styles.intro}>
        Concise, research-backed notes on technology and the changes shaping how
        we build software.
      </p>
      <div className={styles.search}>
        <BlogSearchForm />
      </div>
      <ArticleListSkeleton label="Loading articles…" />
    </section>
  );
}
