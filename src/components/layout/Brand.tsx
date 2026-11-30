import styles from "./Brand.module.css";

export default function Brand() {
  return (
    <a href="#home" className={styles.brand}>
      <span className={styles.brandMark}>M</span>
      <span>Maged Hanafy</span>
    </a>
  );
}
