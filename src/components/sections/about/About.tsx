import Tag from "@/components/ui/Tag";
import styles from "./About.module.css";

const primaryEducation = {
  degree: "Professional Master in Software Engineering",
  school:
    "Faculty of Graduate Studies for Statistical Research - Cairo University",
  years: "2025 - 2026",
};

export default function About() {
  return (
    <section className="rn-section-gap section-separator">
      <div className="section-title center-align">
        <Tag>Get to know me</Tag>
        <h2 className="title">About Me</h2>
      </div>
      <div className={styles["about-text"]}>
        <p>
          I&apos;m a full-stack developer in Cairo. I build web applications
          with React, Next.js, TypeScript and Node, and I care most about the
          part after the demo: citations that resolve, pipelines that run on
          their own, error states that tell the truth.
        </p>
        <p>
          I came to this through a software engineering master&apos;s at Cairo
          University, and the projects below are how I have been teaching myself
          to build things that survive contact with real data.
        </p>
        <p>
          Right now I&apos;m looking for my first full-time role on a team that
          ships. The projects below are what I would want you to judge me on.
        </p>
      </div>

      <div className={styles["timeline-header"]}>
        <h3 className={styles["timeline-heading"]}>Education</h3>
      </div>
      <article className={styles["education-card"]}>
        <div className={styles["education-card-head"]}>
          <div>
            <h4>{primaryEducation.degree}</h4>
            <span className={styles["education-sub"]}>
              {primaryEducation.school}
            </span>
          </div>
          <span className={styles["score-badge"]}>
            {primaryEducation.years}
          </span>
        </div>
      </article>
      <p className={styles["education-extra"]}>
        Pre-Master&apos;s in Software Engineering (2024 - 2025) and Professional
        Graduate Studies Diploma in Software Engineering (2023 - 2024).
      </p>
    </section>
  );
}
