import Link from "next/link";
import { clampPage, getPaginationItems } from "@/lib/blog/pagination";
import styles from "./ArticlePagination.module.css";

type ArticlePaginationProps = {
  currentPage: number;
  pageCount: number;
};

function pageHref(page: number): string {
  return page === 1 ? "/blog" : `/blog?page=${page}`;
}

export default function ArticlePagination({
  currentPage,
  pageCount,
}: ArticlePaginationProps) {
  if (pageCount <= 1) {
    return null;
  }

  const current = clampPage(currentPage, pageCount);
  const items = getPaginationItems(current, pageCount);

  return (
    <nav className={styles.pagination} aria-label="Blog pagination">
      {current > 1 ? (
        <Link
          className={styles.control}
          href={pageHref(current - 1)}
          rel="prev"
          prefetch={false}
        >
          Previous
        </Link>
      ) : (
        <span
          className={`${styles.control} ${styles.disabled}`}
          aria-disabled="true"
        >
          Previous
        </span>
      )}

      <ol className={styles.pages}>
        {items.map((item, index) =>
          item === "ellipsis" ? (
            <li
              key={`ellipsis-${index}`}
              className={styles.ellipsis}
              aria-hidden="true"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                className={`${styles.pageLink} ${
                  item === current ? styles.current : ""
                }`}
                href={pageHref(item)}
                aria-current={item === current ? "page" : undefined}
                prefetch={false}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>

      {current < pageCount ? (
        <Link
          className={styles.control}
          href={pageHref(current + 1)}
          rel="next"
          prefetch={false}
        >
          Next
        </Link>
      ) : (
        <span
          className={`${styles.control} ${styles.disabled}`}
          aria-disabled="true"
        >
          Next
        </span>
      )}
    </nav>
  );
}
