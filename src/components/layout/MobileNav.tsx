import Link from "next/link";
import { usePathname } from "next/navigation";

import { links } from "@/lib/links";

import Brand from "./Brand";
import SocialRow from "../ui/SocialRow";
import { IoCloseCircleOutline } from "react-icons/io5";

import styles from "./MobileNav.module.css";

interface DrawerProps {
  isDrawerOpen: boolean;
  setIsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function MobileNav({
  isDrawerOpen,
  setIsDrawerOpen,
}: DrawerProps) {
  const pathname = usePathname();
  const isActive = pathname;

  if (!isDrawerOpen) return null;

  return (
    <>
      <div
        className={`${styles["mobile-drawer-overlay"]} ${isDrawerOpen ? styles["open"] : ""}`}
        id="mobileOverlay"
        aria-hidden={!isDrawerOpen}
        onClick={() => setIsDrawerOpen(false)}
      ></div>
      <aside
        className={`${styles["mobile-drawer"]} ${isDrawerOpen ? styles["open"] : ""}`}
        id="mobileDrawer"
        aria-label="Mobile Navigation"
        aria-hidden={!isDrawerOpen}
      >
        <div className={styles["mobile-drawer-top"]}>
          <Brand />
          <button
            type="button"
            className={styles["drawer-close-btn"]}
            id="mobileMenuClose"
            aria-label="Close menu"
            onClick={() => setIsDrawerOpen(false)}
          >
            <IoCloseCircleOutline size={22} />
          </button>
        </div>
        <p className={styles["mobile-drawer-desc"]}>
          Full-stack product designer &amp; front-end engineer building crisp,
          accessible digital experiences.
        </p>
        <ul className={styles["mobile-nav-list"]}>
          {links.map((l) => (
            <Link
              className={`${styles["mobile-nav-link"]} ${isActive === l.href ? styles.active : ""}`}

              key={l.href}
              href={l.href}
              onClick={() => setIsDrawerOpen(false)}
            >
              {l.label}
            </Link>
          ))}
        </ul>
        {/* <div className={styles["mobile-drawer-footer"]}> */}
        <SocialRow />
        {/* </div> */}
      </aside>
    </>
  );
}
