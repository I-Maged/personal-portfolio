import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArticlePagination from "@/components/blog/ArticlePagination";

function renderPagination(currentPage: number, pageCount: number) {
  render(<ArticlePagination currentPage={currentPage} pageCount={pageCount} />);
  return screen.getByRole("navigation", { name: "Blog pagination" });
}

describe("ArticlePagination", () => {
  it("renders every page link for at most seven pages", () => {
    const nav = renderPagination(4, 7);

    for (let page = 1; page <= 7; page++) {
      expect(
        within(nav).getByRole("link", { name: String(page) }),
      ).toBeInTheDocument();
    }
    expect(nav).not.toHaveTextContent("…");
  });

  it("links page one to /blog and later pages to their query URL", () => {
    const nav = renderPagination(2, 5);

    expect(within(nav).getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/blog",
    );
    expect(within(nav).getByRole("link", { name: "2" })).toHaveAttribute(
      "href",
      "/blog?page=2",
    );
    expect(within(nav).getByRole("link", { name: "5" })).toHaveAttribute(
      "href",
      "/blog?page=5",
    );
  });

  it("marks only the current page with aria-current", () => {
    const nav = renderPagination(3, 6);

    const current = within(nav).getByRole("link", { name: "3" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(nav.querySelectorAll("[aria-current='page']")).toHaveLength(1);
  });

  it("disables previous on the first page and links to the next page", () => {
    const nav = renderPagination(1, 4);

    expect(
      within(nav).queryByRole("link", { name: "Previous" }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByText("Previous")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(nav).getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/blog?page=2",
    );
  });

  it("links to the previous page and disables next on the last page", () => {
    const nav = renderPagination(4, 4);

    expect(within(nav).getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/blog?page=3",
    );
    expect(
      within(nav).queryByRole("link", { name: "Next" }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByText("Next")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("collapses distant page ranges with hidden ellipses", () => {
    const nav = renderPagination(6, 10);

    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent)
        .filter((label) => /^\d+$/.test(label ?? "")),
    ).toEqual(["1", "5", "6", "7", "10"]);

    const ellipses = nav.querySelectorAll("[aria-hidden='true']");
    expect(ellipses).toHaveLength(2);
    expect(Array.from(ellipses, (node) => node.textContent)).toEqual([
      "…",
      "…",
    ]);
  });

  it("renders nothing when there is only one page", () => {
    const { container } = render(
      <ArticlePagination currentPage={1} pageCount={1} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
