"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./NavLinks.module.css";

import { isActivePath, links } from "@/lib/links";

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className={styles.navLinks} aria-label="Main navigation">
      {links.map((l) => {
        const active = isActivePath(pathname, l.href);

        return (
          <Link
            className={`${active ? styles.active : ""}`}
            aria-current={active ? "page" : undefined}
            key={l.href}
            href={l.href}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
