import Link from "next/link";
import type { IconType } from "react-icons";
import { GoGear } from "react-icons/go";
import { HiMiniCodeBracket } from "react-icons/hi2";
import { LuBrainCircuit } from "react-icons/lu";

import Tag from "@/components/ui/Tag";
import { projectHref } from "@/lib/projects";

import styles from "./WhatIBuild.module.css";

const offerings: {
  id: string;
  title: string;
  description: string;
  linkLabel: string;
  href: string;
  Icon: IconType;
}[] = [
  {
    id: "interfaces",
    title: "Interfaces",
    description:
      "React and Next.js with responsive, data-driven UI. Event Manager's public browse and organizer roster are the example.",
    linkLabel: "See how Event Manager works",
    href: projectHref("event-manager"),
    Icon: HiMiniCodeBracket,
  },
  {
    id: "back-end",
    title: "Back end and data",
    description:
      "Node, Postgres and Prisma. The daily blog runs on a pipeline I built: feeds, a relevance gate, extraction and writing.",
    linkLabel: "See how the blog runs",
    href: projectHref("blog-pipeline"),
    Icon: GoGear,
  },
  {
    id: "retrieval",
    title: "AI and retrieval",
    description:
      "Embeddings, vector search and citation resolution. The legal assistant answers only from retrieved law and names the article and page.",
    linkLabel: "See how answers are cited",
    href: projectHref("rag"),
    Icon: LuBrainCircuit,
  },
];

export default function WhatIBuild() {
  return (
    <section
      className="rn-section-gap section-separator"
      id="what-i-build"
      aria-labelledby="what-i-build-title"
    >
      <div className="section-title center-align">
        <Tag>What I build</Tag>
        <h2 className="title" id="what-i-build-title">
          Three things I can show you
        </h2>
      </div>

      <div className={styles["features-grid"]}>
        {offerings.map(({ id, title, description, linkLabel, href, Icon }) => (
          <article key={id} className={styles["service-card"]}>
            <div className={styles["service-inner"]}>
              <div className={styles["service-icon"]} aria-hidden="true">
                <Icon size={45} />
              </div>
              <h3 className={styles["service-title"]}>{title}</h3>
              <p className={styles["service-desc"]}>{description}</p>
              <Link className={styles["card-link"]} href={href}>
                {linkLabel}
                <span aria-hidden="true"> →</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
