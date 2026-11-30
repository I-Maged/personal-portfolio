import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import BlogSearchForm from "@/components/blog/BlogSearchForm";

describe("BlogSearchForm", () => {
  it("provides a visible label and a submit action for semantic search", () => {
    render(<BlogSearchForm />);

    expect(screen.getByRole("search")).toHaveAttribute(
      "action",
      "/blog/search",
    );
    expect(
      screen.getByRole("searchbox", { name: "Search the journal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Search articles" }),
    ).toBeInTheDocument();
  });
});
