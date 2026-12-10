import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Brand from "@/components/layout/Brand";
import NavLinks from "@/components/layout/NavLinks";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { links } from "@/lib/links";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

describe("Brand", () => {
  it("links the monogram and name back to the home page", () => {
    render(<Brand />);

    const link = screen.getByRole("link", { name: "MMaged" });
    expect(link).toHaveAttribute("href", "/");
  });
});

describe("NavLinks", () => {
  it("provides labelled section and route links", () => {
    render(<NavLinks />);

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(links.length);
    links.forEach((link) => {
      expect(screen.getByRole("link", { name: link.label })).toHaveAttribute(
        "href",
        link.href,
      );
    });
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
    expect(drawer()).toHaveAttribute("aria-hidden", "false");
    expect(overlay()).toHaveAttribute("aria-hidden", "false");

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
});

describe("Footer", () => {
  it("renders the current year and the signature", async () => {
    const footer = await (Footer as () => Promise<React.ReactElement>)();
    render(footer);

    const year = new Date().getFullYear();
    expect(
      screen.getByText(new RegExp(`© ${year} Maged Hanafy`)),
    ).toBeInTheDocument();
    expect(screen.getByText("♥")).toBeInTheDocument();
  });
});
