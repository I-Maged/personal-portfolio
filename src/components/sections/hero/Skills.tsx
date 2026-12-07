import styles from "./Skills.module.css";

import { TiHtml5 } from "react-icons/ti";
import { FaCss } from "react-icons/fa6";
import { FaReact, FaNode } from "react-icons/fa";
import { RiTailwindCssFill } from "react-icons/ri";
import { IoLogoJavascript } from "react-icons/io";
import { TbBrandTypescript, TbBrandNextjs } from "react-icons/tb";
import { SiPostgresql } from "react-icons/si";
import { SiPrisma } from "react-icons/si";
import { FaGitAlt } from "react-icons/fa";
import { FaGithub } from "react-icons/fa";

export default function Skills() {
  return (
    <div className={`${styles["skills"]}`}>
      <TiHtml5 className={`${styles["icon"]}`} color="#F54927" title="HTML" />
      <FaCss className={`${styles["icon"]}`} color="#663399" title="CSS" />
      <RiTailwindCssFill
        className={`${styles["icon"]}`}
        color="#38BDF8"
        title="TailwindCSS"
      />
      <IoLogoJavascript
        className={`${styles["icon"]}`}
        color="#F7DF1E"
        title="JavaScript"
      />
      <TbBrandTypescript
        className={`${styles["icon"]}`}
        color="#3178C6"
        title="TypeScript"
      />
      <FaReact
        className={`${styles["icon"]}`}
        color="#61DAFB"
        title="ReactJS"
      />
      <TbBrandNextjs
        className={`${styles["icon"]}`}
        color="#ffffff"
        title="NextJS"
      />
      <FaNode className={`${styles["icon"]}`} color="#339933" title="NodeJS" />
      <SiPostgresql
        className={`${styles["icon"]}`}
        color="#336791"
        title="PostgreSQL"
      />
      <SiPrisma
        className={`${styles["icon"]}`}
        color="#2D3748"
        title="Prisma"
      />
      <FaGitAlt className={`${styles["icon"]}`} color="#F1502F" title="Git" />
      <FaGithub
        className={`${styles["icon"]}`}
        color="#ffffff"
        title="GitHub"
      />
    </div>
  );
}
