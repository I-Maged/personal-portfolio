import { describe, expect, it } from "vitest";
import {
  projectHref,
  projects,
  type Project,
  type ProjectLink,
} from "@/lib/projects";

function projectText(project: Project): string {
  return [
    project.id,
    project.name,
    project.whatItIs,
    project.hardPart,
    ...project.stack,
    ...project.links.flatMap((link) => [link.label, link.href]),
    project.image?.src ?? "",
    project.image?.alt ?? "",
    project.image?.caption ?? "",
  ].join(" ");
}

function isValidProjectLink(link: ProjectLink): boolean {
  if (link.href.startsWith("https://")) {
    try {
      return new URL(link.href).protocol === "https:";
    } catch {
      return false;
    }
  }

  return link.href.startsWith("/") && !link.href.startsWith("//");
}

describe("projects data", () => {
  it("lists the three projects in page order with unique anchors", () => {
    expect(projects.map((project) => project.id)).toEqual([
      "rag",
      "blog-pipeline",
      "site",
    ]);
    expect(new Set(projects.map((project) => project.id)).size).toBe(
      projects.length,
    );

    projects.forEach((project) => {
      expect(projectHref(project.id)).toBe(`/projects#${project.id}`);
    });
  });

  it("gives every project copy, a stack and at least one link", () => {
    projects.forEach((project) => {
      expect(project.name.trim()).not.toBe("");
      expect(project.whatItIs.trim()).not.toBe("");
      expect(project.hardPart.trim()).not.toBe("");
      expect(project.stack.length).toBeGreaterThan(0);
      expect(project.links.length).toBeGreaterThan(0);
    });
  });

  it("routes every link to an https URL or an internal path", () => {
    projects.forEach((project) => {
      project.links.forEach((link) => {
        expect(link.label.trim()).not.toBe("");
        expect(
          isValidProjectLink(link),
          `${project.id}: ${link.href} must be https or an internal path`,
        ).toBe(true);
      });
    });
  });

  it("points the site project at the portfolio repository", () => {
    const site = projects.find((project) => project.id === "site");

    expect(site?.whatItIs).toBe(
      "Next.js App Router with server components, a Postgres-backed blog with semantic search, and a design system built from scratch.",
    );
    expect(site?.links).toEqual([
      {
        label: "Source on GitHub",
        href: "https://github.com/I-Maged/personal-portfolio",
      },
    ]);
    expect(site?.links.some((link) => link.href === "/")).toBe(false);
  });

  it("serves the RAG answer image from local public assets", () => {
    const rag = projects.find((project) => project.id === "rag");

    expect(rag?.image).toMatchObject({
      src: "/projects/rag/answer-citations.png",
      width: 1731,
      height: 1190,
    });
    expect(rag?.image?.alt.length).toBeGreaterThan(40);

    projects.forEach((project) => {
      if (!project.image) return;
      expect(project.image.src.startsWith("/")).toBe(true);
      expect(project.image.src).not.toContain("raw.githubusercontent.com");
    });
  });

  it("uses no em dash in any project copy", () => {
    projects.forEach((project) => {
      expect(projectText(project)).not.toContain("\u2014");
    });
  });
});
