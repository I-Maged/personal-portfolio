import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArticleCard from "@/components/blog/ArticleCard";

describe("ArticleCard", () => {
  it("links its heading to the published article route", () => {
    render(
      <ArticleCard
        article={{
          slug: "runtime-update",
          title: "A useful runtime update",
          summary: "A concise summary of the release.",
          publishedAt: new Date("2026-11-30T10:00:00.000Z"),
          sourceCount: 2,
        }}
      />,
    );

    expect(
      screen.getByRole("link", { name: "A useful runtime update" }),
    ).toHaveAttribute("href", "/blog/runtime-update");
    expect(screen.getByText("2 sources")).toBeInTheDocument();
  });

  it("uses singular wording for one source", () => {
    render(
      <ArticleCard
        article={{
          slug: "one",
          title: "One source",
          summary: "Summary",
          publishedAt: null,
          sourceCount: 1,
        }}
      />,
    );

    expect(screen.getByText("1 source")).toBeInTheDocument();
  });

  it("falls back to a relative date and omits an unknown source count", () => {
    render(
      <ArticleCard
        article={{
          slug: "one",
          title: "Recently published article",
          summary: "Summary",
          publishedAt: null,
        }}
      />,
    );

    expect(screen.getByText("Recently published")).toBeInTheDocument();
    expect(screen.queryByText(/source/)).toBeNull();
  });

  it("provides an accessible read link and a machine-readable date", () => {
    render(
      <ArticleCard
        article={{
          slug: "one",
          title: "One",
          summary: "Summary",
          publishedAt: new Date("2026-11-30T10:00:00.000Z"),
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Read One" })).toHaveAttribute(
      "href",
      "/blog/one",
    );
    expect(screen.getByRole("time")).toHaveAttribute(
      "datetime",
      "2026-11-30T10:00:00.000Z",
    );
  });
});
