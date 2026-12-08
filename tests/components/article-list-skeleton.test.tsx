import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArticleListSkeleton from "@/components/blog/ArticleListSkeleton";

describe("ArticleListSkeleton", () => {
  it("renders the requested number of card placeholders and an accessible status", () => {
    const { container } = render(
      <ArticleListSkeleton count={3} label="Loading published articles…" />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading published articles…",
    );
    expect(container.querySelectorAll(".card")).toHaveLength(3);
    expect(container.querySelectorAll(".bar").length).toBeGreaterThan(3);
  });

  it("hides the shimmer bars from assistive technology", () => {
    const { container } = render(<ArticleListSkeleton count={1} />);

    expect(container.querySelector(".grid")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(container.querySelector(".card")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("adds relevance placeholders for search results", () => {
    const { container } = render(
      <ArticleListSkeleton count={2} showRelevance />,
    );

    expect(container.querySelectorAll(".relevanceBar")).toHaveLength(2);
  });

  it("defaults to four placeholders", () => {
    const { container } = render(<ArticleListSkeleton />);

    expect(container.querySelectorAll(".card")).toHaveLength(4);
  });
});
