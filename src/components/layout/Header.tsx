"use client";

import { useEffect, useRef, useState, Suspense } from "react";

import NavLinks from "./NavLinks";
import Brand from "./Brand";
import Button from "../ui/Button";
import MobileNav from "./MobileNav";

import styles from "./Header.module.css";

import { RxHamburgerMenu } from "react-icons/rx";

export default function Header() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 8);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      <header
        className={`${styles["site-header"]}${isSticky ? ` ${styles["is-sticky"]}` : ""}`}
        id="siteHeader"
      >
        <div className={styles["header-inner"]}>
          <Brand />

          <Suspense>
            <NavLinks />
          </Suspense>

          <div className={styles["header-actions"]}>
            <Button href="/contact">Let&apos;s Talk ↗</Button>

            <button
              ref={menuButtonRef}
              type="button"
              className={styles["mobile-toggle-btn"]}
              id="mobileMenuOpen"
              aria-label="Open menu"
              onClick={() => setIsDrawerOpen(true)}
              aria-expanded={isDrawerOpen}
              aria-controls="mobileDrawer"
            >
              <RxHamburgerMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      <Suspense>
        <MobileNav
          isDrawerOpen={isDrawerOpen}
          setIsDrawerOpen={setIsDrawerOpen}
          returnFocusRef={menuButtonRef}
        />
      </Suspense>
    </>
  );
}
