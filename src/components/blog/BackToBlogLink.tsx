import Link from "next/link";
import styles from "./BackToBlogLink.module.css";

export default function BackToBlogLink() {
  return (
    <Link className={styles.backLink} href="/blog">
      Back to all articles
    </Link>
  );
}
