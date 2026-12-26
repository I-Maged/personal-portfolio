import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Brand from "@/components/layout/Brand";
import NavLinks from "@/components/layout/NavLinks";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { links } from "@/lib/links";

const navigation = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();

  return {
    ...actual,
    usePathname: () => navigation.pathname,
  };
});

beforeEach(() => {
  navigation.pathname = "/";
});

describe("Brand", () => {
  it("links the monogram and name back to the home page", () => {
    render(<Brand />);

    const link = screen.getByRole("link", { name: "MMaged" });
    expect(link).toHaveAttribute("href", "/");
  });
});

describe("NavLinks", () => {
  it("provides Home, Projects, Blog and Contact links in order", () => {
    render(<NavLinks />);

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(nav).toBeInTheDocument();
    const renderedLinks = within(nav).getAllByRole("link");
    expect(renderedLinks).toHaveLength(links.length);
    renderedLinks.forEach((link, index) => {
      expect(link).toHaveAccessibleName(links[index].label);
      expect(link).toHaveAttribute("href", links[index].href);
    });
    expect(renderedLinks.map((link) => link.textContent)).toEqual([
      "Home",
      "Projects",
      "Blog",
      "Contact",
    ]);
  });

  it("marks only Home as current on the root path", () => {
    render(<NavLinks />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    ["Projects", "Blog", "Contact"].forEach((name) => {
      expect(screen.getByRole("link", { name })).not.toHaveAttribute(
        "aria-current",
      );
    });
  });

  it("keeps Blog active on an article path", () => {
    navigation.pathname = "/blog/some-slug";
    const { container } = render(<NavLinks />);

    const blog = screen.getByRole("link", { name: "Blog" });
    expect(blog).toHaveAttribute("aria-current", "page");
    expect(blog).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(container.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it.each([
    ["/projects", "Projects"],
    ["/projects/site", "Projects"],
    ["/blog/search", "Blog"],
  ])("marks %s with the matching section", (pathname, activeLabel) => {
    navigation.pathname = pathname;
    render(<NavLinks />);

    const active = screen.getByRole("link", { name: activeLabel });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(active).toHaveClass("active");
    expect(screen.getAllByRole("link")).toHaveLength(links.length);
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("does not match sibling prefixes such as /blogger", () => {
    navigation.pathname = "/blogger";
    render(<NavLinks />);

    expect(document.querySelectorAll("[aria-current]")).toHaveLength(0);
  });
});

describe("Header", () => {
  function drawer() {
    return document.getElementById("mobileDrawer");
  }

  function overlay() {
    return document.getElementById("mobileOverlay");
  }

  it("starts with a closed mobile drawer and a contact CTA", () => {
    render(<Header />);

    expect(drawer()).toBeNull();
    expect(overlay()).toBeNull();
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("link", { name: "Let's Talk ↗" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  it("opens and closes the drawer with the toggle buttons", () => {
    render(<Header />);
    const toggle = screen.getByRole("button", { name: "Open menu" });

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(drawer()).toHaveAttribute("aria-modal", "true");
    expect(overlay()).toHaveAttribute("aria-hidden", "true");

    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(drawer()).toBeNull();
    expect(overlay()).toBeNull();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the drawer when the overlay or a mobile link is used", () => {
    render(<Header />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(overlay()!);
    expect(drawer()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(within(drawer()!).getByRole("link", { name: "Home" }));
    expect(drawer()).toBeNull();
  });

  describe("sticky state", () => {
    function setScrollY(value: number) {
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        writable: true,
        value,
      });
    }

    afterEach(() => {
      setScrollY(0);
    });

    it("adds is-sticky above the threshold and removes it at the top", () => {
      const { container } = render(<Header />);
      const header = container.querySelector("header")!;

      expect(header).not.toHaveClass("is-sticky");

      setScrollY(9);
      fireEvent.scroll(window);
      expect(header).toHaveClass("is-sticky");

      setScrollY(8);
      fireEvent.scroll(window);
      expect(header).not.toHaveClass("is-sticky");

      setScrollY(0);
      fireEvent.scroll(window);
      expect(header).not.toHaveClass("is-sticky");
    });

    it("registers a passive scroll listener and cleans it up on unmount", () => {
      const addSpy = vi.spyOn(window, "addEventListener");
      const removeSpy = vi.spyOn(window, "removeEventListener");
      const { unmount } = render(<Header />);

      const scrollCall = addSpy.mock.calls.find(
        ([eventName]) => eventName === "scroll",
      );
      expect(scrollCall?.[1]).toEqual(expect.any(Function));
      expect(scrollCall?.[2]).toEqual({ passive: true });

      unmount();
      expect(removeSpy).toHaveBeenCalledWith("scroll", scrollCall![1]);
      addSpy.mockRestore();
      removeSpy.mockRestore();
    });

    it("applies the sticky class immediately when mounted mid-page", () => {
      setScrollY(40);
      const { container } = render(<Header />);

      expect(container.querySelector("header")).toHaveClass("is-sticky");
    });
  });
});

describe("Footer", () => {
  it("renders the 2026 signature without the old crafted line or heart", () => {
    render(<Footer />);

    expect(screen.getByText(/© 2026 Maged Hanafy\./)).toBeInTheDocument();
    expect(screen.queryByText(/Crafted with care/)).toBeNull();
    expect(screen.queryByText("♥")).toBeNull();
  });
});
