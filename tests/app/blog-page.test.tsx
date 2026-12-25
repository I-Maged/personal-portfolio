import {
  Children,
  Suspense,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BlogPage, { metadata } from "@/app/blog/page";

const mocks = vi.hoisted(() => ({ listPublishedArticles: vi.fn() }));
vi.mock("@/lib/blog/data", () => ({
  listPublishedArticles: mocks.listPublishedArticles,
}));

type SuspenseElement = ReactElement<{
  children: ReactElement;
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

async function renderPublishedArticles() {
  const suspense = findSuspense(BlogPage());
  if (!suspense) throw new Error("Suspense boundary not found");
  const component = suspense.props.children.type as () => Promise<ReactNode>;
  const node = await component();
  return render(node as ReactElement);
}

describe("BlogPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listPublishedArticles.mockResolvedValue([]);
  });

  it("describes the journal in its metadata", () => {
    expect(metadata.title).toBe("Tech Journal | Maged Hanafy");
    expect(metadata.description).toContain("source-backed technology articles");
    expect(metadata.alternates?.canonical).toBe("/blog");
    expect(metadata.openGraph?.url).toBe("/blog");
  });

  it("renders the heading and the semantic search form", () => {
    render(<BlogPage />);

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
    mocks.listPublishedArticles.mockResolvedValue([
      {
        id: "a-1",
        slug: "first-article",
        title: "First article",
        summary: "The first summary.",
        createdAt: new Date("2026-11-29T00:00:00.000Z"),
        publishedAt: new Date("2026-11-30T00:00:00.000Z"),
        sources: [{ id: "s-1", title: "Source", url: "https://example.com" }],
      },
      {
        id: "a-2",
        slug: "second-article",
        title: "Second article",
        summary: "The second summary.",
        createdAt: new Date("2026-11-28T00:00:00.000Z"),
        publishedAt: new Date("2026-11-29T00:00:00.000Z"),
        sources: [],
      },
    ]);

    await renderPublishedArticles();

    expect(mocks.listPublishedArticles).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "First article" })).toHaveAttribute(
      "href",
      "/blog/first-article",
    );
    expect(
      screen.getByRole("link", { name: "Second article" }),
    ).toHaveAttribute("href", "/blog/second-article");
    expect(screen.getByText("1 source")).toBeInTheDocument();
    expect(screen.getByText("The second summary.")).toBeInTheDocument();
  });

  it("explains the empty state when nothing is published", async () => {
    await renderPublishedArticles();

    expect(
      screen.getByRole("heading", {
        name: "The next edition is in the works.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/New technology stories are researched daily/),
    ).toBeInTheDocument();
  });

  it("provides a card skeleton fallback while articles load", () => {
    const suspense = findSuspense(BlogPage());
    if (!suspense) throw new Error("Suspense boundary not found");

    const rendered = render(suspense.props.fallback);

    expect(rendered.getByRole("status")).toHaveTextContent(
      "Loading published articles…",
    );
    expect(rendered.container.querySelectorAll(".card")).toHaveLength(4);
  });
});
