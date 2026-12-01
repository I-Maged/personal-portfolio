import styles from "./Brand.module.css";
import Link from "next/link";

export default function Brand() {
  return (
    <Link href="/" className={styles.brand}>
      <span className={styles.brandMark}>M</span>
      <span>Maged</span>
    </Link>
  );
}
