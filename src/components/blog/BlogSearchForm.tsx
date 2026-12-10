import { MAX_SEARCH_QUERY_LENGTH } from "@/lib/blog/search-query";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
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
      <Field label="Search the journal" htmlFor="blog-search-query">
        <div className={styles.controls}>
          <input
            id="blog-search-query"
            type="search"
            name="q"
            defaultValue={initialQuery}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            placeholder="Try “AI coding tools”"
          />

          <Button type="submit" className={styles.submit}>
            Search articles <span aria-hidden="true">↗</span>
          </Button>
        </div>
      </Field>
    </form>
  );
}
