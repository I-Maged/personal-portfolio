import styles from "./HeroCopy.module.css";
import Tag from "@/components/ui/Tag";
import HeroActions from "./HeroActions";
import Skills from "./Skills";

export default function HeroCopy() {
  return (
    <div className={styles.heroCopy}>
      <Tag>Full-Stack Developer</Tag>
      <h1>
        Hi, I&apos;m <span>Maged</span>. I build web apps end to end.
      </h1>
      <h2>React, Next.js, TypeScript, Node and Postgres.</h2>
      <p>
        My latest project answers Arabic legal questions and names the law, the
        article and the page behind every answer. The blog on this site is
        written by a pipeline I built and run: feeds, a relevance gate, article
        extraction, then the writing.
      </p>
      <HeroActions />
      <div className={styles.miniTitle}>Skills I use:</div>
      <Skills />
      <p className={styles.skillsNote}>
        Also: pgvector, embeddings, RAG, citation resolution.
      </p>
    </div>
  );
}
