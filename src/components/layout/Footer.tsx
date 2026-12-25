import SocialRow from "../ui/SocialRow";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles["site-footer"]}>
      <SocialRow />© 2026 Maged Hanafy.
    </footer>
  );
}
