import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Loading from "@/app/blog/search/loading";

describe("BlogSearchPage loading", () => {
  it("shows the search shell and five result skeletons with relevance bars", () => {
    const { container } = render(<Loading />);

    expect(
      screen.getByRole("heading", {
        name: "Find the idea you have in mind.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all articles" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading search…");
    expect(container.querySelectorAll(".card")).toHaveLength(5);
    expect(container.querySelectorAll(".relevanceBar")).toHaveLength(5);
  });
});
