import styles from "./HeroCopy.module.css";
import Tag from "@/components/ui/Tag";
import HeroActions from "./HeroActions";
import Skills from "./Skills";

export default function HeroCopy() {
  return (
    <div className={styles.heroCopy}>
      <Tag>Welcome to my world</Tag>
      <h1>
        Hi, I&apos;m <span>Maged</span>
        <br />A Creative Developer.
      </h1>
      <h2>I build thoughtful digital experiences.</h2>
      <p>
        I&apos;m a web developer focused on creating clean, accessible, and
        engaging digital products. I turn complex ideas into simple experiences
        that people love to use.
      </p>
      <HeroActions />
      <div className={styles.miniTitle}>Skills I use:</div>
      <Skills />
    </div>
  );
}
