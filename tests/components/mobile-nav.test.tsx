import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Header from "@/components/layout/Header";

const navigation = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();

  return {
    ...actual,
    usePathname: () => navigation.pathname,
  };
});

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const DRAWER_DESCRIPTION =
  "Full-stack developer in Cairo. I build web apps with React, Next.js, TypeScript and Node, and I ship an Arabic legal assistant that cites the law, the article and the page.";

function renderHeader() {
  return render(
    <>
      <Header />
      <main data-testid="page">
        <button type="button">Behind the drawer</button>
      </main>
      <footer data-testid="site-footer">Footer</footer>
    </>,
  );
}

function getDrawer() {
  return screen.getByRole("dialog", { name: "Mobile Navigation" });
}

function getMenuButton() {
  return screen.getByRole("button", { name: "Open menu" });
}

function getDrawerFocusables(drawer: HTMLElement) {
  return Array.from(
    drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      !element.hasAttribute("disabled") &&
      !element.closest("[inert]") &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

async function openDrawer() {
  const user = userEvent.setup();
  await user.click(getMenuButton());
  return user;
}

beforeEach(() => {
  navigation.pathname = "/";
});

afterEach(() => {
  document.body.style.overflow = "";
});

describe("Mobile navigation dialog", () => {
  it("renders the new description and wraps every nav link in a list item", async () => {
    renderHeader();
    await openDrawer();
    const drawer = getDrawer();

    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(within(drawer).getByText(DRAWER_DESCRIPTION)).toBeInTheDocument();

    const list = within(drawer).getByRole("list");
    expect(Array.from(list.children)).toHaveLength(4);
    Array.from(list.children).forEach((item) => {
      expect(item.tagName).toBe("LI");
    });

    const navLinks = within(list).getAllByRole("link");
    expect(navLinks.map((link) => link.textContent)).toEqual([
      "Home",
      "Projects",
      "Blog",
      "Contact",
    ]);
    navLinks.forEach((link) => {
      expect(link.parentElement?.tagName).toBe("LI");
    });
  });

  it("moves focus to the close button, makes the page inert and locks scroll", async () => {
    document.body.style.overflow = "auto";
    const { container } = renderHeader();
    const header = container.querySelector("header")!;
    const main = screen.getByTestId("page");
    const footer = screen.getByTestId("site-footer");

    await openDrawer();
    const drawer = getDrawer();

    expect(
      within(drawer).getByRole("button", { name: "Close menu" }),
    ).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    expect(header).toHaveAttribute("inert");
    expect(main).toHaveAttribute("inert");
    expect(footer).toHaveAttribute("inert");
    expect(drawer).not.toHaveAttribute("inert");
  });

  it("closes with Escape, restores the page and returns focus to the toggle", async () => {
    document.body.style.overflow = "auto";
    const { container } = renderHeader();
    const menu = getMenuButton();
    const header = container.querySelector("header")!;
    const main = screen.getByTestId("page");
    const footer = screen.getByTestId("site-footer");

    const user = await openDrawer();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(menu).toHaveFocus();
    expect(header).not.toHaveAttribute("inert");
    expect(main).not.toHaveAttribute("inert");
    expect(footer).not.toHaveAttribute("inert");
    expect(document.body.style.overflow).toBe("auto");
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it.each(["close-button", "overlay", "link"] as const)(
    "returns focus to the toggle when closing via %s",
    async (method) => {
      renderHeader();
      const menu = getMenuButton();
      const user = await openDrawer();
      const drawer = getDrawer();

      if (method === "close-button") {
        await user.click(
          within(drawer).getByRole("button", { name: "Close menu" }),
        );
      } else if (method === "overlay") {
        fireEvent.click(document.getElementById("mobileOverlay")!);
      } else {
        fireEvent.click(within(drawer).getByRole("link", { name: "Home" }));
      }

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(menu).toHaveFocus();
    },
  );

  it("keeps a sibling that was already inert inert after closing", async () => {
    renderHeader();
    const main = screen.getByTestId("page");
    const footer = screen.getByTestId("site-footer");
    main.setAttribute("inert", "");

    const user = await openDrawer();
    expect(footer).toHaveAttribute("inert");
    await user.keyboard("{Escape}");

    expect(main).toHaveAttribute("inert");
    expect(footer).not.toHaveAttribute("inert");
  });

  it("wraps Tab and Shift+Tab inside the drawer", async () => {
    renderHeader();
    const user = await openDrawer();
    const drawer = getDrawer();
    const focusables = getDrawerFocusables(drawer);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    first.focus();
    await user.tab({ shift: true });
    expect(last).toHaveFocus();

    await user.tab();
    expect(first).toHaveFocus();
  });

  it("pulls focus into the drawer when Tab arrives from outside", async () => {
    renderHeader();
    const user = await openDrawer();
    const drawer = getDrawer();
    const first = getDrawerFocusables(drawer)[0];

    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);

    await user.tab();
    expect(first).toHaveFocus();
  });

  it.each([
    ["/blog/some-slug", "Blog"],
    ["/projects", "Projects"],
    ["/projects/site", "Projects"],
  ])(
    "marks the active section in the drawer on %s",
    async (pathname, label) => {
      navigation.pathname = pathname;
      renderHeader();
      await openDrawer();
      const drawer = getDrawer();

      const active = within(drawer).getByRole("link", { name: label });
      expect(active).toHaveAttribute("aria-current", "page");
      expect(active).toHaveClass("active");
      expect(drawer.querySelectorAll("[aria-current]")).toHaveLength(1);
    },
  );
});
