"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./Header.module.css";
import NavLinks from "./NavLinks";
import Brand from "./Brand";

export default function Header() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);

  return (
    <>
      <header
        className={`${styles["site-header"]} ${isHeaderScrolled ? styles["scrolled"] : ""}`}
        id="siteHeader"
      >
        <div className={styles["header-inner"]}>
          {/*    <a
            href="#home"
            className={styles["brand-logo"]}
            aria-label="AlexBio Home"
          >
            <span className={styles["brand-avatar"]} aria-hidden="true">
              <svg
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="32" cy="32" r="32" fill="#1b1e22" />
                <circle cx="32" cy="25" r="11" fill="#d9c2b2" />
                <path
                  d="M21 23c0-7 5-12 11-12s11 5 11 12c-2-4-6-6-11-6s-9 2-11 6z"
                  fill="#2c2420"
                />
                <rect
                  x="22"
                  y="23"
                  width="8"
                  height="5"
                  rx="1.5"
                  stroke="#181a1d"
                  strokeWidth="1.6"
                />
                <rect
                  x="34"
                  y="23"
                  width="8"
                  height="5"
                  rx="1.5"
                  stroke="#181a1d"
                  strokeWidth="1.6"
                />
                <line
                  x1="30"
                  y1="25.5"
                  x2="34"
                  y2="25.5"
                  stroke="#181a1d"
                  strokeWidth="1.5"
                />
                <path d="M14 58c2-11 9-17 18-17s16 6 18 17" fill="#253042" />
                <path d="M26 42l6 8 6-8" fill="#eef1f5" />
              </svg>
            </span>
            <span className={styles["brand-text"]}>ALEXBIO</span>
          </a> */}

          <Brand />

          <NavLinks />

          <div className={styles["header-actions"]}>
            <a href="#contacts" className={`rn-btn ${styles["header-cta"]}`}>
              Let&apos;s Talk <span>↗</span>
            </a>

            <button
              type="button"
              className={styles["mobile-toggle-btn"]}
              id="mobileMenuOpen"
              aria-label="Open menu"
              onClick={() => setIsDrawerOpen(true)}
              aria-expanded="false"
              aria-controls="mobileDrawer"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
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
          <a href="#home" className={styles["brand-logo"]}>
            <span className={styles["brand-avatar"]} aria-hidden="true">
              <svg
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="32" cy="32" r="32" fill="#1b1e22" />
                <circle cx="32" cy="25" r="11" fill="#d9c2b2" />
                <path
                  d="M21 23c0-7 5-12 11-12s11 5 11 12c-2-4-6-6-11-6s-9 2-11 6z"
                  fill="#2c2420"
                />
                <path d="M14 58c2-11 9-17 18-17s16 6 18 17" fill="#253042" />
              </svg>
            </span>
            <span className={styles["brand-text"]}>ALEXBIO</span>
          </a>
          <button
            type="button"
            className={styles["drawer-close-btn"]}
            id="mobileMenuClose"
            aria-label="Close menu"
            onClick={() => setIsDrawerOpen(false)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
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
          <div className={styles["social-row"]}>
            <a
              href="#contacts"
              className={styles["icon-tile"]}
              aria-label="GitHub"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
              </svg>
            </a>
            <a
              href="#contacts"
              className={styles["icon-tile"]}
              aria-label="Twitter"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
              </svg>
            </a>
            <a
              href="#contacts"
              className={styles["icon-tile"]}
              aria-label="LinkedIn"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
