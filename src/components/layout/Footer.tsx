import { cacheLife } from "next/cache";

import SocialRow from "../ui/SocialRow";
import styles from "./Footer.module.css";

async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function Footer() {
  const currentYear: number = await getCurrentYear();

  return (
    <footer className={styles["site-footer"]}>
      <SocialRow />© {currentYear} Maged Hanafy. Crafted with care.{" "}
      <span>♥</span>
    </footer>
  );
}
