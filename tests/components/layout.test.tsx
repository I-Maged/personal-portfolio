import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Brand from "@/components/layout/Brand";
import NavLinks from "@/components/layout/NavLinks";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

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
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute(
      "href",
      "/blog",
    );
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(screen.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "#features",
    );
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });
});

describe("Header", () => {
  function drawer() {
    // The drawer is aria-hidden while closed, so it is not in the a11y tree.
    return document.getElementById("mobileDrawer")!;
  }

  it("starts with a closed mobile drawer and a contact CTA", () => {
    render(<Header />);

    expect(drawer()).toHaveAttribute("aria-hidden", "true");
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
    const { container } = render(<Header />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(drawer()).toHaveAttribute("aria-hidden", "false");
    expect(container.querySelector("#mobileOverlay")).toHaveAttribute(
      "aria-hidden",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(drawer()).toHaveAttribute("aria-hidden", "true");
  });

  it("closes the drawer when the overlay or a mobile link is used", () => {
    const { container } = render(<Header />);
    const overlay = container.querySelector("#mobileOverlay")!;

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(overlay);
    expect(drawer()).toHaveAttribute("aria-hidden", "true");

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("link", { name: "Home" }));
    expect(drawer()).toHaveAttribute("aria-hidden", "true");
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
