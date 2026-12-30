import Image from "next/image";
import Link from "next/link";

import Tag from "@/components/ui/Tag";
import { projects, type ProjectLink } from "@/lib/projects";
import { pageMetadata } from "@/lib/site";

import styles from "./projects.module.css";

export const metadata = pageMetadata({
  path: "/projects",
  title: "Projects | Maged Hanafy",
  description:
    "An Arabic legal assistant that cites Egyptian law, a daily writing pipeline, and a full-stack events platform with waitlists and organizer rosters.",
});

function isExternal(href: string) {
  return href.startsWith("https://");
}

function ProjectLinkItem({ link }: { link: ProjectLink }) {
  if (isExternal(link.href)) {
    return (
      <a
        className={styles["project-link"]}
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {link.label}
        <span aria-hidden="true"> ↗</span>
      </a>
    );
  }

  return (
    <Link className={styles["project-link"]} href={link.href}>
      {link.label}
      <span aria-hidden="true"> →</span>
    </Link>
  );
}

export default function ProjectsPage() {
  return (
    <div className={styles["page"]}>
      <header className={styles["page-header"]}>
        <Tag>Projects</Tag>
        <h1 className={styles["page-title"]}>Three things I built and run.</h1>
        <p className={styles["page-intro"]}>
          An Arabic legal assistant that cites Egyptian law, the daily pipeline
          that writes this blog, and an events platform with waitlists and
          organizer rosters. For each: what it is, the hard part, the stack and
          the links.
        </p>
      </header>

      <div className={styles["project-list"]}>
        {projects.map((project, index) => (
          <article
            key={project.id}
            id={project.id}
            className={styles["project"]}
            aria-labelledby={`${project.id}-title`}
          >
            <div className={styles["project-heading"]}>
              <span className={styles["project-index"]} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2
                id={`${project.id}-title`}
                className={styles["project-title"]}
              >
                {project.name}
              </h2>
            </div>

            <div className={styles["project-grid"]}>
              <div className={styles["project-copy"]}>
                <section>
                  <h3 className={styles["section-label"]}>What it is</h3>
                  <p>{project.whatItIs}</p>
                </section>
                <section>
                  <h3 className={styles["section-label"]}>The hard part</h3>
                  <p>{project.hardPart}</p>
                </section>
              </div>

              <div className={styles["project-details"]}>
                <section>
                  <h3 className={styles["section-label"]}>Stack</h3>
                  <ul className={styles["stack-list"]}>
                    {project.stack.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3 className={styles["section-label"]}>Links</h3>
                  <ul className={styles["link-list"]}>
                    {project.links.map((link) => (
                      <li key={link.href}>
                        <ProjectLinkItem link={link} />
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>

            {project.image ? (
              <figure className={styles["project-figure"]}>
                <Image
                  className={styles["project-image"]}
                  src={project.image.src}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  sizes="(max-width: 767px) 92vw, (max-width: 1199px) 86vw, 1120px"
                />
                <figcaption className={styles["project-caption"]}>
                  {project.image.caption}
                </figcaption>
              </figure>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
