import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProjectsPage, { metadata } from "@/app/projects/page";
import { projects } from "@/lib/projects";

describe("ProjectsPage", () => {
  it("describes the projects in its metadata", () => {
    expect(metadata.title).toBe("Projects | Maged Hanafy");
    expect(metadata.description).toContain("Arabic legal assistant");
    expect(metadata.description).toContain("full-stack events platform");
    expect(String(metadata.description)).not.toContain("\u2014");
    expect(metadata.alternates?.canonical).toBe("/projects");
    expect(metadata.openGraph?.url).toBe("/projects");
    expect(metadata.alternates?.canonical).not.toBe("/");
    expect(metadata.openGraph?.url).not.toBe("/");
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({
        url: "/opengraph-image",
        width: 1200,
        height: 630,
      }),
    ]);
  });

  it("renders the page heading and one anchored section per project", () => {
    const { container } = render(<ProjectsPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Three things I built and run.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Projects")).toBeInTheDocument();
    expect(
      screen.getByText(/An Arabic legal assistant that cites Egyptian law/),
    ).toBeInTheDocument();

    const articles = screen.getAllByRole("article");
    expect(articles).toHaveLength(projects.length);
    articles.forEach((article, index) => {
      const project = projects[index];

      expect(article).toHaveAttribute("id", project.id);
      expect(
        within(article).getByRole("heading", { level: 2, name: project.name }),
      ).toBeInTheDocument();
      ["What it is", "The hard part", "Stack", "Links"].forEach((label) => {
        expect(
          within(article).getByRole("heading", { level: 3, name: label }),
        ).toBeInTheDocument();
      });
    });
    expect(container.querySelectorAll("article")).toHaveLength(3);
  });

  it("renders each project's supplied copy, stack and working links", () => {
    render(<ProjectsPage />);

    const rag = document.getElementById("rag")!;
    const blog = document.getElementById("blog-pipeline")!;
    const eventManager = document.getElementById("event-manager")!;

    expect(within(rag).getByText(projects[0].whatItIs)).toBeInTheDocument();
    expect(within(rag).getByText(projects[0].hardPart)).toBeInTheDocument();
    expect(
      within(rag).getByRole("link", { name: "Live site" }),
    ).toHaveAttribute("href", "https://egyptian-legislation-rag.vercel.app/");
    expect(
      within(rag).getByRole("link", { name: "Source on GitHub" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/I-Maged/egyptian-legislation-RAG-v3",
    );
    expect(
      within(rag).getByRole("link", { name: "Demo video" }),
    ).toHaveAttribute("href", "https://youtu.be/AQzdPt-Wy4I");
    rag.querySelectorAll("a").forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });

    expect(within(blog).getByText(projects[1].whatItIs)).toBeInTheDocument();
    expect(within(blog).getByText(projects[1].hardPart)).toBeInTheDocument();
    expect(
      within(blog).getByRole("link", { name: "Read the blog" }),
    ).toHaveAttribute("href", "/blog");

    expect(
      within(eventManager).getByText(projects[2].whatItIs),
    ).toBeInTheDocument();
    expect(
      within(eventManager).getByText(projects[2].hardPart),
    ).toBeInTheDocument();
    expect(
      within(eventManager).getByRole("link", { name: "Live site" }),
    ).toHaveAttribute("href", "https://event-manager-topaz-nine.vercel.app/");
    const eventManagerLink = within(eventManager).getByRole("link", {
      name: "Source on GitHub",
    });
    expect(eventManagerLink).toHaveAttribute(
      "href",
      "https://github.com/I-Maged/event-manager",
    );
    expect(eventManagerLink).toHaveAttribute("target", "_blank");
    eventManager.querySelectorAll("a").forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });

    projects.forEach((project) => {
      project.stack.forEach((item) => {
        const article = document.getElementById(project.id)!;
        expect(within(article).getByText(item)).toBeInTheDocument();
      });
    });
  });

  it("shows the RAG answer screenshot with descriptive alt text", () => {
    render(<ProjectsPage />);
    const rag = document.getElementById("rag")!;
    const image = within(rag).getByRole("img", {
      name: projects[0].image!.alt,
    });

    expect(image.getAttribute("src")).toContain("answer-citations");
    expect(image).toHaveAttribute("width", "1731");
    expect(image).toHaveAttribute("height", "1190");
    expect(
      within(rag).getByText(
        "An answer with inline citation markers and sources that name the law, article and page.",
      ),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("article img")).toHaveLength(2);
  });

  it("shows the Event Manager browse screenshot with descriptive alt text", () => {
    render(<ProjectsPage />);
    const eventManager = document.getElementById("event-manager")!;
    const image = within(eventManager).getByRole("img", {
      name: projects[2].image!.alt,
    });

    expect(image.getAttribute("src")).toContain("browse");
    expect(image).toHaveAttribute("width", "1440");
    expect(image).toHaveAttribute("height", "1400");
    expect(
      within(eventManager).getByText(
        "Public browse with semantic search, category filters and live RSVP counts.",
      ),
    ).toBeInTheDocument();
  });

  it("contains no raw GitHub asset links or em dashes", () => {
    const { container } = render(<ProjectsPage />);

    expect(container.innerHTML).not.toContain("raw.githubusercontent.com");
    expect(container.textContent).not.toContain("\u2014");
  });
});
