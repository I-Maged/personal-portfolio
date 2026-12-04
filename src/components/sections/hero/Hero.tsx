import styles from "./Hero.module.css";

import HeroCopy from "./HeroCopy";
import HeroImage from "./HeroImage";

export default function Hero() {
  return (
    <section className={styles.hero} id="home">
      <div className={styles.heroGrid}>
        <HeroCopy />
        <HeroImage />
      </div>
    </section>
  );
}
