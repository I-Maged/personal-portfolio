import styles from "./PortraitFrame.module.css";
import Portrait from "./Portrait";

export default function PortraitFrame() {
  return (
    <div className={styles.portraitFrame}>
      <Portrait />
    </div>
  );
}
