import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Loading from "@/app/blog/loading";

describe("BlogPage loading", () => {
  it("shows the page heading, search form, and card skeletons", () => {
    const { container } = render(<Loading />);

    expect(
      screen.getByRole("heading", {
        name: "Ideas and updates worth your time.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading articles…");
    expect(container.querySelectorAll(".card")).toHaveLength(4);
  });
});
