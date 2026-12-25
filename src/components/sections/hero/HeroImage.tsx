import Image from "next/image";
import Link from "next/link";

import styles from "./HeroImage.module.css";

export default function HeroImage() {
  return (
    <div className={styles.heroImage}>
      <Link
        className={styles.frame}
        href="/projects#rag"
        aria-label="Open the Egyptian Legislation RAG project to see how answers cite the law, article and page."
      >
        <Image
          className={styles.image}
          src="/projects/rag/answer-citations.png"
          alt="The legal assistant answering a question about notice periods, with three citation cards and a sources list naming the law, article and page."
          width={1731}
          height={1190}
          preload
          sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1320px) 45vw, 580px"
        />
      </Link>
    </div>
  );
}
