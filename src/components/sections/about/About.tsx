import Tag from "@/components/ui/Tag";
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
        <Tag>Get to know me</Tag>
        <h2 className="title">About Me</h2>
      </div>
      <div className={styles["about-text"]}>
        <p>
          I’m a software engineer with a Professional Master’s degree in
          Software Engineering and experience building both frontend and backend
          applications. During my studies, I collaborated on team projects and
          independently developed software solutions, strengthening my ability
          to work across the full development process, from understanding
          requirements and designing interfaces to implementing functionality
          and solving technical challenges.
        </p>
        <p>
          I enjoy turning ideas into reliable, user-focused applications and
          writing code that is clear, maintainable, and practical. Working on
          both collaborative and solo projects has helped me develop strong
          problem-solving, communication, and self-management skills.
        </p>
        <p>
          I’m continuously improving my skills, exploring new technologies, and
          looking for opportunities to contribute to meaningful software
          projects. If you’re interested in working together or hiring a junior
          software developer, feel free to get in touch.
        </p>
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
