import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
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
});
