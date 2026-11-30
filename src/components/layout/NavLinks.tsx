import Link from "next/link";
import styles from "./NavLinks.module.css";

const links = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#portfolio", label: "Portfolio" },
  { href: "#resume", label: "Resume" },
  { href: "#clients", label: "Clients" },
  { href: "#pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "#contact", label: "Contact" },
];

export default function NavLinks() {
  return (
    <nav className={`${styles.navLinks}`.trim()} aria-label="Main navigation">
      {links.map((l) =>
        l.href.startsWith("/") ? (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ) : (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ),
      )}
    </nav>
  );
}
