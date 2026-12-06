import styles from "./About.module.css";

const timelines = [
  { edu: "Professional Master in Software Engineering", year: "2025 - 2026" },
  { edu: "Pre-Master's in Software Engineering", year: "2024 - 2025" },
  {
    edu: "Professional Graduate Studies Diploma in Software Engineering",
    year: "2023 - 2024",
  },
];

export default function About() {
  return (
    <section className="rn-section-gap section-separator">
      <div className="section-title center-align">
        <h2 className="title">About Me</h2>
      </div>

      <div className={styles["timeline-header"]}>
        <h3 className={styles["timeline-heading"]}>Education</h3>
      </div>
      <div className={styles["timeline-list"]}>
        {timelines.map((timeline, i) => (
          <article key={i} className={styles["timeline-card"]}>
            <div className={styles["timeline-card-head"]}>
              <div>
                <h4>{timeline.edu}</h4>
                <span className={styles["timeline-sub"]}>
                  Faculty of Graduate Studies for Statistical Research - Cairo
                  University
                </span>
              </div>
              <span className={styles["score-badge"]}>{timeline.year}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
