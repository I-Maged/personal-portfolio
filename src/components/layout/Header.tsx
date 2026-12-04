"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./Header.module.css";
import NavLinks from "./NavLinks";
import Brand from "./Brand";
import Button from "../ui/Button";

import { RxHamburgerMenu } from "react-icons/rx";
import { IoCloseCircleOutline } from "react-icons/io5";

import { FaGithub } from "react-icons/fa";
import { FaLinkedin } from "react-icons/fa";

export default function Header() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <>
      <header className={`${styles["site-header"]}`} id="siteHeader">
        <div className={styles["header-inner"]}>
          <Brand />

          <NavLinks />

          <div className={styles["header-actions"]}>
            {/* <a href="#contacts" className={`rn-btn ${styles["header-cta"]}`}>
              Let&apos;s Talk <span>↗</span>
            </a> */}
            <Button href="/contact">Let&apos;s Talk ↗</Button>

            <button
              type="button"
              className={styles["mobile-toggle-btn"]}
              id="mobileMenuOpen"
              aria-label="Open menu"
              onClick={() => setIsDrawerOpen(true)}
              aria-expanded="false"
              aria-controls="mobileDrawer"
            >
              <RxHamburgerMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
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
          <li>
            <a
              href="#home"
              className={`${styles["mobile-nav-link"]} ${styles["active"]}`}
              onClick={() => setIsDrawerOpen(false)}
            >
              Home
            </a>
          </li>
          <li>
            <a
              href="#features"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Features
            </a>
          </li>
          <li>
            <a
              href="#portfolio"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Portfolio
            </a>
          </li>
          <li>
            <a
              href="#resume"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Resume
            </a>
          </li>
          <li>
            <a
              href="#testimonial"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Testimonial
            </a>
          </li>
          <li>
            <a
              href="#clients"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Clients
            </a>
          </li>
          <li>
            <a
              href="#pricing"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Pricing
            </a>
          </li>
          <li>
            <Link
              href="/blog"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Blog
            </Link>
          </li>
          <li>
            <a
              href="#contacts"
              className={styles["mobile-nav-link"]}
              onClick={() => setIsDrawerOpen(false)}
            >
              Contacts
            </a>
          </li>
        </ul>
        <div className={styles["mobile-drawer-social"]}>
          <span className={styles["social-label"]}>FIND WITH ME</span>
          <div className="social-row">
            <FaGithub
              size={32}
              color="#2EA043"
              className={styles["icon-tile"]}
            />
            <FaLinkedin
              size={32}
              color="#0A66C2"
              className={styles["icon-tile"]}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
