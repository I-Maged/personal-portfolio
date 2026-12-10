import styles from "./SearchNotice.module.css";

export default function SearchNotice({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <p className={styles.notice} role="alert">
      {children}
    </p>
  );
}
