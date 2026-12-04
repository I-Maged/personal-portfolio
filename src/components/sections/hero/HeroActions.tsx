import styles from "./HeroActions.module.css";
import Button from "@/components/ui/Button";

export default function HeroActions() {
  return (
    <div className={styles.heroActions}>
      <Button href="/contact">Say Hello ↗</Button>
      <Button href="/contact">View My Work ↓</Button>
    </div>
  );
}
