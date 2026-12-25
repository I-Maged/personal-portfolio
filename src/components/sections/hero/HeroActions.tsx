import styles from "./HeroActions.module.css";
import Button from "@/components/ui/Button";

export default function HeroActions() {
  return (
    <div className={styles.heroActions}>
      <Button href="/projects">See my work ↓</Button>
      <Button href="/contact">Say hello ↗</Button>
    </div>
  );
}
