import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Home, { metadata } from "@/app/page";

describe("Home", () => {
  it("declares the home page canonical and Open Graph URL", () => {
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.openGraph?.url).toBe("/");
  });

  it("renders the hero, about and What I build sections with the new copy", () => {
    const { container } = render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hi, I'm Maged. I build web apps end to end.",
    );
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "React, Next.js, TypeScript, Node and Postgres.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See my work →" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getByRole("link", { name: "Say hello ↗" })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "About Me" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Three things I can show you",
      }),
    ).toBeInTheDocument();

    const cards = screen.getAllByRole("article");
    const card = cards.find((article) =>
      within(article).queryByRole("heading", { level: 3, name: "Interfaces" }),
    );
    expect(card).toBeDefined();
    expect(
      within(card!).getByRole("link", {
        name: "See how Event Manager works",
      }),
    ).toHaveAttribute("href", "/projects#event-manager");
    expect(container.textContent).not.toContain("Crafted with care");
    expect(container.textContent).not.toContain("\u2014");
  });
});
