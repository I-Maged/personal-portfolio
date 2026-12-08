import styles from "./BlogSearchForm.module.css";

type BlogSearchFormProps = {
  initialQuery?: string;
};

export default function BlogSearchForm({
  initialQuery = "",
}: BlogSearchFormProps) {
  return (
    <form
      action="/blog/search"
      method="get"
      role="search"
      className={styles.form}
    >
      <label htmlFor="blog-search-query">Search the journal</label>
      <div className={styles.controls}>
        <input
          id="blog-search-query"
          type="search"
          name="q"
          defaultValue={initialQuery}
          maxLength={300}
          placeholder="Try “AI coding tools”"
        />

        <button className="rn-btn" type="submit">
          Search articles ↗
        </button>
      </div>
    </form>
  );
}
