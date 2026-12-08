import styles from "./Services.module.css";
import Tag from "@/components/ui/Tag";

import type { IconType } from "react-icons";

import { HiMiniCodeBracket } from "react-icons/hi2";
import { GoGear } from "react-icons/go";
import { FaLaptopCode } from "react-icons/fa";
import { LuBrainCircuit } from "react-icons/lu";

const services: {
  id: string;
  title: string;
  description: string;
  Icon: IconType;
}[] = [
  {
    id: "frontend",
    title: "Frontend",
    Icon: HiMiniCodeBracket,
    description:
      "Building responsive, accessible interfaces that turn designs into intuitive, high-performing experiences across devices and modern browsers.",
  },
  {
    id: "backend",
    title: "Backend",
    Icon: GoGear,
    description:
      "Developing secure, scalable server-side systems, APIs, and databases that power reliable applications and seamless data-driven functionality.",
  },
  {
    id: "fullstack",
    title: "Full-Stack",
    Icon: FaLaptopCode,
    description:
      "Delivering end-to-end applications, connecting polished user interfaces with robust backend services, databases, and reliable deployment workflows.",
  },
  {
    id: "aIEngineering",
    title: "AI Engineering",
    Icon: LuBrainCircuit,
    description:
      "Integrating intelligent models into practical products, building AI-powered features that automate processes, enhance decisions, and improve user experiences.",
  },
];

export default function Services() {
  return (
    <section className="rn-section-gap section-separator" id="features">
      <div className="section-title center-align">
        <Tag>Services</Tag>
        <h2 className="title">What I Do</h2>
      </div>

      <div className={styles["features-grid"]}>
        {services.map(({ id, title, description, Icon }) => (
          <article key={id} className={styles["service-card"]}>
            <div className={styles["service-inner"]}>
              <div className={styles["service-icon"]} aria-hidden="true">
                <Icon size={45} />
              </div>
              <h3 className={styles["service-title"]}>{title}</h3>
              <p className={styles["service-desc"]}>{description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
