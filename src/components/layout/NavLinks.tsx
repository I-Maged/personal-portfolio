"use client";

import Link from "next/link";
import styles from "./NavLinks.module.css";
import { usePathname } from "next/navigation";

import { links } from "@/lib/links";

export default function NavLinks() {
  const pathname = usePathname();
  const isActive = pathname;

  return (
    <nav className={styles.navLinks} aria-label="Main navigation">
      {links.map((l) => (
        <Link
          className={`${isActive === l.href ? styles.active : ""}`}

          key={l.href}
          href={l.href}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
