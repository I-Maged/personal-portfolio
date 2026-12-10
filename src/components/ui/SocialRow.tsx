import Link from "next/link";
import Tag from "./Tag";
import styles from "./SocialRow.module.css";
import { FaGithub, FaLinkedin } from "react-icons/fa";

export default function SocialRow() {
  return (
    <div className={styles["social-container"]}>
      <Tag>FIND ME HERE</Tag>

      <div className="social-row">
        <Link
          href="https://github.com/I-Maged"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaGithub
            size={32}
            color="#2EA043"
            title="GitHub"
            className={styles["icon-tile"]}
          />
        </Link>
        <Link
          href="https://www.linkedin.com/in/maged-ibrahim/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaLinkedin
            size={32}
            color="#0A66C2"
            title="LinkedIn"
            className={styles["icon-tile"]}
          />
        </Link>
      </div>
    </div>
  );
}
