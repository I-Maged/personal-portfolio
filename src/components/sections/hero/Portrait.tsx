import styles from "./Portrait.module.css";

export default function Portrait() {
  return (
    <div
      className={styles.portrait}
      role="img"
      aria-label="Abstract portrait placeholder"
    />
  );
}
