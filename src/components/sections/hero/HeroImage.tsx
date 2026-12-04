import styles from "./HeroImage.module.css";
import PortraitFrame from "./PortraitFrame";

export default function HeroImage() {
  return (
    <div className={styles.heroImage}>
      <PortraitFrame />
    </div>
  );
}
