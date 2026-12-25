"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";

import { isActivePath, links } from "@/lib/links";

import Brand from "./Brand";
import SocialRow from "../ui/SocialRow";
import { IoCloseCircleOutline } from "react-icons/io5";

import styles from "./MobileNav.module.css";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Make every page-level sibling inert and restore the previous state later. */
function makePageInert(drawer: HTMLElement, backdrop: HTMLElement | null) {
  const undo: Array<() => void> = [];
  let ancestor: Element | null = drawer;

  while (ancestor && ancestor !== document.body) {
    const parent: HTMLElement | null = ancestor.parentElement;
    if (!parent) break;

    for (
      let sibling: Element | null = parent.firstElementChild;
      sibling;
      sibling = sibling.nextElementSibling
    ) {
      if (sibling === ancestor || sibling === backdrop) continue;
      if (ancestor.contains(sibling) || sibling.contains(ancestor)) continue;
      if (!(sibling instanceof HTMLElement)) continue;

      const hadInert = sibling.hasAttribute("inert");
      sibling.setAttribute("inert", "");
      undo.push(() => {
        if (!hadInert) sibling.removeAttribute("inert");
      });
    }

    ancestor = parent;
  }

  return () => undo.forEach((restore) => restore());
}

interface DrawerProps {
  isDrawerOpen: boolean;
  setIsDrawerOpen: Dispatch<SetStateAction<boolean>>;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

export default function MobileNav({ isDrawerOpen, ...props }: DrawerProps) {
  if (!isDrawerOpen) return null;

  return <MobileDrawer {...props} />;
}

function MobileDrawer({
  setIsDrawerOpen,
  returnFocusRef,
}: Omit<DrawerProps, "isDrawerOpen">) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;

    const returnFocusTarget = returnFocusRef.current;
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const restoreInert = makePageInert(drawer, backdropRef.current);

    function getFocusables(): HTMLElement[] {
      if (!drawer) return [];

      return Array.from(
        drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          !element.hasAttribute("disabled") &&
          !element.closest("[inert]") &&
          element.getAttribute("aria-hidden") !== "true",
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsDrawerOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = getFocusables();
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!active || !drawer?.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      restoreInert();
      document.body.style.overflow = previousOverflow;
      returnFocusTarget?.focus();
    };
  }, [returnFocusRef, setIsDrawerOpen]);

  return (
    <>
      <div
        ref={backdropRef}
        className={`${styles["mobile-drawer-overlay"]} ${styles["open"]}`}
        id="mobileOverlay"
        aria-hidden="true"
        onClick={() => setIsDrawerOpen(false)}
      ></div>
      <aside
        ref={drawerRef}
        className={`${styles["mobile-drawer"]} ${styles["open"]}`}
        id="mobileDrawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
      >
        <div className={styles["mobile-drawer-top"]}>
          <Brand />
          <button
            ref={closeButtonRef}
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
          Full-stack developer in Cairo. I build web apps with React, Next.js,
          TypeScript and Node, and I ship an Arabic legal assistant that cites
          the law, the article and the page.
        </p>
        <ul className={styles["mobile-nav-list"]}>
          {links.map((l) => {
            const active = isActivePath(pathname, l.href);

            return (
              <li key={l.href}>
                <Link
                  className={`${styles["mobile-nav-link"]} ${active ? styles.active : ""}`}
                  aria-current={active ? "page" : undefined}
                  href={l.href}
                  onClick={() => setIsDrawerOpen(false)}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <SocialRow />
      </aside>
    </>
  );
}
