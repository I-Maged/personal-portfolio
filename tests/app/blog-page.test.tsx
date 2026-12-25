import {
  Children,
  Suspense,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BlogPage, { generateMetadata } from "@/app/blog/page";

const mocks = vi.hoisted(() => ({
  listPublishedArticles: vi.fn(),
  countPublishedArticles: vi.fn(),
}));
vi.mock("@/lib/blog/data", () => ({
  PAGE_SIZE: 8,
  listPublishedArticles: mocks.listPublishedArticles,
  countPublishedArticles: mocks.countPublishedArticles,
}));

type SearchParams = Promise<{ page?: string | string[] }>;
type BlogPageProps = { searchParams: SearchParams };

type SuspenseElement = ReactElement<{
  children: ReactElement<BlogPageProps>;
  fallback: ReactElement;
}>;

function findSuspense(node: ReactNode): SuspenseElement | null {
  if (!isValidElement(node)) return null;
  if (node.type === Suspense) return node as SuspenseElement;

  for (const child of Children.toArray(
    (node.props as { children?: ReactNode }).children,
  )) {
    const found: SuspenseElement | null = findSuspense(child);
    if (found) return found;
  }
  return null;
}

async function renderPublishedArticles(searchParams: SearchParams) {
  const suspense = findSuspense(BlogPage({ searchParams }));
  if (!suspense) throw new Error("Suspense boundary not found");
  const component = suspense.props.children.type as (
    props: BlogPageProps,
  ) => Promise<ReactNode>;
  const node = await component({ searchParams });
  return render(node as ReactElement);
}

const firstArticle = {
  id: "a-1",
  slug: "first-article",
  title: "First article",
  summary: "The first summary.",
  createdAt: new Date("2026-11-29T00:00:00.000Z"),
  publishedAt: new Date("2026-11-30T00:00:00.000Z"),
  sources: [{ id: "s-1", title: "Source", url: "https://example.com" }],
};

const secondArticle = {
  id: "a-2",
  slug: "second-article",
  title: "Second article",
  summary: "The second summary.",
  createdAt: new Date("2026-11-28T00:00:00.000Z"),
  publishedAt: new Date("2026-11-29T00:00:00.000Z"),
  sources: [],
};

describe("BlogPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listPublishedArticles.mockResolvedValue({
      articles: [],
      total: 0,
      pageCount: 0,
    });
    mocks.countPublishedArticles.mockResolvedValue(44);
  });

  describe("metadata", () => {
    it("describes the journal and canonicalizes the first page", async () => {
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({}),
      });

      expect(metadata.title).toBe("Tech Journal | Maged Hanafy");
      expect(metadata.description).toContain(
        "source-backed technology articles",
      );
      expect(metadata.alternates?.canonical).toBe("/blog");
      expect(metadata.openGraph?.url).toBe("/blog");
    });

    it.each([undefined, "1", "0", "-1", "abc", ["1", "2"]])(
      "canonicalizes page %j to /blog",
      async (page) => {
        const metadata = await generateMetadata({
          searchParams: Promise.resolve({ page }),
        });

        expect(metadata.alternates?.canonical).toBe("/blog");
        expect(metadata.openGraph?.url).toBe("/blog");
      },
    );

    it("keeps the configured title and uses the requested later page URL", async () => {
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({ page: "2" }),
      });

      expect(metadata.title).toBe("Tech Journal | Maged Hanafy");
      expect(metadata.alternates?.canonical).toBe("/blog?page=2");
      expect(metadata.openGraph?.url).toBe("/blog?page=2");
    });

    it("clamps page 99 to the last page when 44 articles are published", async () => {
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({ page: "99" }),
      });

      expect(metadata.alternates?.canonical).toBe("/blog?page=6");
      expect(metadata.openGraph?.url).toBe("/blog?page=6");
    });

    it("keeps page=abc canonical at /blog when 44 articles are published", async () => {
      const metadata = await generateMetadata({
        searchParams: Promise.resolve({ page: "abc" }),
      });

      expect(metadata.alternates?.canonical).toBe("/blog");
      expect(metadata.openGraph?.url).toBe("/blog");
    });
  });

  it("renders the heading and the semantic search form", async () => {
    render(<BlogPage searchParams={Promise.resolve({})} />);

    expect(
      screen.getByRole("heading", {
        name: "Notes on building software.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Short, sourced posts on AI and software engineering. Every claim links to the article it came from.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("search")).toHaveAttribute(
      "action",
      "/blog/search",
    );
  });

  it("renders one card per published article", async () => {
    mocks.listPublishedArticles.mockResolvedValue({
      articles: [firstArticle, secondArticle],
      total: 2,
      pageCount: 1,
    });

    await renderPublishedArticles(Promise.resolve({}));

    expect(mocks.listPublishedArticles).toHaveBeenCalledWith({
      page: 1,
      pageSize: 8,
    });
    expect(screen.getByRole("link", { name: "First article" })).toHaveAttribute(
      "href",
      "/blog/first-article",
    );
    expect(
      screen.getByRole("link", { name: "Second article" }),
    ).toHaveAttribute("href", "/blog/second-article");
    expect(screen.getByText("1 source")).toBeInTheDocument();
    expect(screen.getByText("The second summary.")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Blog pagination" }),
    ).not.toBeInTheDocument();
  });

  it("renders the requested page and pagination below the grid", async () => {
    mocks.listPublishedArticles.mockResolvedValue({
      articles: [firstArticle],
      total: 44,
      pageCount: 6,
    });

    const { container } = await renderPublishedArticles(
      Promise.resolve({ page: "2" }),
    );

    expect(mocks.listPublishedArticles).toHaveBeenCalledWith({
      page: 2,
      pageSize: 8,
    });
    const grid = container.querySelector(".articleGrid");
    const nav = screen.getByRole("navigation", { name: "Blog pagination" });
    expect(grid).not.toBeNull();
    if (!grid) throw new Error("Article grid not found");
    expect(
      grid.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(nav).getByRole("link", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it.each(["0", "-1", "abc", "2.5"])(
    "treats page %s as the first page",
    async (page) => {
      mocks.listPublishedArticles.mockResolvedValue({
        articles: [firstArticle],
        total: 44,
        pageCount: 6,
      });

      const { container } = await renderPublishedArticles(
        Promise.resolve({ page }),
      );
      const nav = screen.getByRole("navigation", { name: "Blog pagination" });

      expect(mocks.listPublishedArticles).toHaveBeenCalledWith({
        page: 1,
        pageSize: 8,
      });
      expect(within(nav).getByRole("link", { name: "1" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        container.querySelector("[aria-current='page']"),
      ).toHaveTextContent("1");
    },
  );

  it("clamps a page beyond the end to the last page", async () => {
    mocks.listPublishedArticles.mockResolvedValue({
      articles: [firstArticle],
      total: 44,
      pageCount: 6,
    });

    await renderPublishedArticles(Promise.resolve({ page: "99" }));
    const nav = screen.getByRole("navigation", { name: "Blog pagination" });

    expect(mocks.listPublishedArticles).toHaveBeenCalledWith({
      page: 99,
      pageSize: 8,
    });
    expect(within(nav).getByRole("link", { name: "6" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("explains the empty state when nothing is published", async () => {
    await renderPublishedArticles(Promise.resolve({}));

    expect(
      screen.getByRole("heading", {
        name: "The next edition is in the works.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/New technology stories are researched daily/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Blog pagination" }),
    ).not.toBeInTheDocument();
  });

  it("provides a card skeleton fallback while articles load", () => {
    const suspense = findSuspense(
      BlogPage({ searchParams: Promise.resolve({}) }),
    );
    if (!suspense) throw new Error("Suspense boundary not found");

    const rendered = render(suspense.props.fallback);

    expect(rendered.getByRole("status")).toHaveTextContent(
      "Loading published articles…",
    );
    expect(rendered.container.querySelectorAll(".card")).toHaveLength(4);
  });
});
