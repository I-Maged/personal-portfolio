import styles from "./Skills.module.css";

import { TiHtml5 } from "react-icons/ti";
import { FaCss } from "react-icons/fa6";
import { FaReact, FaNode } from "react-icons/fa";
import { RiTailwindCssFill } from "react-icons/ri";
import { IoLogoJavascript } from "react-icons/io";
import { TbBrandTypescript, TbBrandNextjs } from "react-icons/tb";

export default function Skills() {
  return (
    <div className={`${styles["skills"]}`}>
      <TiHtml5 className={`${styles["icon"]}`} color="#F54927" />
      <FaCss className={`${styles["icon"]}`} color="#663399" />
      <RiTailwindCssFill className={`${styles["icon"]}`} color="#38BDF8" />
      <IoLogoJavascript className={`${styles["icon"]}`} color="#F7DF1E" />
      <TbBrandTypescript className={`${styles["icon"]}`} color="#3178C6" />
      <FaReact className={`${styles["icon"]}`} color="#61DAFB" />
      <TbBrandNextjs className={`${styles["icon"]}`} color="#ffffff" />
      <FaNode className={`${styles["icon"]}`} color="#339933" />
    </div>
  );
}
