import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import About from "@/components/sections/about/About";
import Hero from "@/components/sections/hero/Hero";
import HeroActions from "@/components/sections/hero/HeroActions";
import HeroCopy from "@/components/sections/hero/HeroCopy";
import HeroImage from "@/components/sections/hero/HeroImage";
import Skills from "@/components/sections/hero/Skills";
import WhatIBuild from "@/components/sections/what-i-build/WhatIBuild";
import { projects } from "@/lib/projects";

const HERO_IMAGE_ALT =
  "The legal assistant answering a question about notice periods, with three citation cards and a sources list naming the law, article and page.";
const HERO_LINK_NAME =
  "Open the Egyptian Legislation RAG project to see how answers cite the law, article and page.";
const HERO_PARAGRAPH =
  "My latest project answers Arabic legal questions and names the law, the article and the page behind every answer. The blog on this site is written by a pipeline I built and run: feeds, a relevance gate, article extraction, then the writing.";

describe("Hero", () => {
  it("renders the introduction copy and a linked screenshot in the home section", () => {
    const { container } = render(<Hero />);

    expect(container.querySelector("section#home")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hi, I'm Maged. I build web apps end to end.",
    );
    const link = screen.getByRole("link", { name: HERO_LINK_NAME });
    expect(link).toHaveAttribute("href", "/projects#rag");
    expect(
      within(link).getByRole("img", { name: HERO_IMAGE_ALT }),
    ).toHaveAttribute("alt", HERO_IMAGE_ALT);
    expect(
      screen.queryByRole("img", { name: "Abstract portrait placeholder" }),
    ).toBeNull();
  });
});

describe("HeroCopy", () => {
  it("introduces the full-stack developer with the new copy, actions and skills", () => {
    const { container } = render(<HeroCopy />);

    expect(screen.getByText("Full-Stack Developer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hi, I'm Maged. I build web apps end to end.",
    );
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "React, Next.js, TypeScript, Node and Postgres.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(HERO_PARAGRAPH)).toBeInTheDocument();
    expect(
      screen.getByText("Also: pgvector, embeddings, RAG, citation resolution."),
    ).toBeInTheDocument();
    expect(screen.getByText("Skills I use:")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See my work →" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getByRole("link", { name: "Say hello ↗" })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(container.querySelectorAll("svg")).toHaveLength(14);
  });
});

describe("HeroActions", () => {
  it("links work to projects and the greeting to contact", () => {
    render(<HeroActions />);

    expect(screen.getByRole("link", { name: "See my work →" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getByRole("link", { name: "Say hello ↗" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });
});

describe("HeroImage", () => {
  it("links the framed RAG answer screenshot to the RAG project", () => {
    const { container } = render(<HeroImage />);

    const link = screen.getByRole("link", { name: HERO_LINK_NAME });
    expect(link).toHaveAttribute("href", "/projects#rag");

    const image = within(link).getByRole("img", { name: HERO_IMAGE_ALT });
    expect(image).toHaveAttribute("alt", HERO_IMAGE_ALT);
    expect(image.getAttribute("alt")?.trim()).not.toBe("");
    expect(image.getAttribute("src")).toContain("answer-citations");
    expect(image).toHaveAttribute("width", "1731");
    expect(image).toHaveAttribute("height", "1190");
    expect(image).toHaveAttribute("sizes");
    expect(container.firstElementChild).toBe(link.parentElement);
  });
});

describe("Skills", () => {
  it("shows fourteen technology icons", () => {
    const { container } = render(<Skills />);
    expect(container.querySelectorAll("svg")).toHaveLength(14);
  });
});

describe("About", () => {
  it("renders the two new paragraphs and the condensed education list", () => {
    const { container } = render(<About />);

    expect(
      screen.getByRole("heading", { level: 2, name: "About Me" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Education" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "I'm a full-stack developer in Cairo. I build web applications with React, Next.js, TypeScript and Node, and I care most about the part after the demo: citations that resolve, pipelines that run on their own, error states that tell the truth.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Right now I'm looking for my first full-time role on a team that ships. The projects below are what I would want you to judge me on.",
      ),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("article")).toHaveLength(1);
    expect(
      screen.getByText("Professional Master in Software Engineering"),
    ).toBeInTheDocument();
    expect(screen.getByText("2025 - 2026")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Faculty of Graduate Studies for Statistical Research - Cairo University",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Pre-Master's in Software Engineering (2024 - 2025) and Professional Graduate Studies Diploma in Software Engineering (2023 - 2024).",
      ),
    ).toBeInTheDocument();
  });
});

describe("WhatIBuild", () => {
  const expectedOfferings = [
    {
      title: "Interfaces",
      description:
        "React and Next.js with responsive, data-driven UI. Event Manager's public browse and organizer roster are the example.",
      linkLabel: "See how Event Manager works",
      href: "/projects#event-manager",
    },
    {
      title: "Back end and data",
      description:
        "Node, Postgres and Prisma. The daily blog runs on a pipeline I built: feeds, a relevance gate, extraction and writing.",
      linkLabel: "See how the blog runs",
      href: "/projects#blog-pipeline",
    },
    {
      title: "AI and retrieval",
      description:
        "Embeddings, vector search and citation resolution. The legal assistant answers only from retrieved law and names the article and page.",
      linkLabel: "See how answers are cited",
      href: "/projects#rag",
    },
  ];

  it("renders the What I build heading", () => {
    const { container } = render(<WhatIBuild />);

    expect(container.querySelector("section#what-i-build")).toBeInTheDocument();
    expect(screen.getByText("What I build")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Three things I can show you",
      }),
    ).toBeInTheDocument();
  });

  it("renders one card per offering in order", () => {
    render(<WhatIBuild />);

    expect(screen.getAllByRole("article")).toHaveLength(
      expectedOfferings.length,
    );
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(expectedOfferings.map(({ title }) => title));
  });

  it("pairs each offering with its description and project link", () => {
    render(<WhatIBuild />);

    screen.getAllByRole("article").forEach((card, index) => {
      const { title, description, linkLabel, href } = expectedOfferings[index];

      expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe(
        title,
      );
      expect(within(card).getByText(description)).toBeInTheDocument();
      expect(
        within(card).getByRole("link", { name: linkLabel }),
      ).toHaveAttribute("href", href);
    });
  });

  it("points every card link at a real project anchor", () => {
    render(<WhatIBuild />);
    const projectIds = new Set(projects.map((project) => project.id));

    screen.getAllByRole("article").forEach((card) => {
      const link = within(card).getByRole("link");
      const href = link.getAttribute("href") ?? "";

      expect(href).toMatch(/^\/projects#[a-z-]+$/);
      expect(projectIds.has(href.slice("/projects#".length))).toBe(true);
    });
  });

  it("keeps the offering icons decorative", () => {
    const { container } = render(<WhatIBuild />);
    const icons = container.querySelectorAll("svg");

    expect(icons).toHaveLength(expectedOfferings.length);
    icons.forEach((icon) => {
      expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
