import {
  Children,
  Suspense,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BlogSearchPage, { generateMetadata } from "@/app/blog/search/page";

const mocks = vi.hoisted(() => ({ searchPublishedArticles: vi.fn() }));
vi.mock("@/lib/blog/data", () => ({
  searchPublishedArticles: mocks.searchPublishedArticles,
}));

type SearchParams = Promise<{ q?: string | string[] }>;
type SearchProps = { searchParams: SearchParams };

type SuspenseElement = ReactElement<{
  children: ReactElement<SearchProps>;
  fallback: ReactNode;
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

function suspenseFor(searchParams: SearchParams) {
  const suspense = findSuspense(BlogSearchPage({ searchParams }));
  if (!suspense) throw new Error("Suspense boundary not found");
  return suspense;
}

async function renderContent(q?: string | string[]) {
  const suspense = suspenseFor(Promise.resolve({ q }));
  const component = suspense.props.children.type as (
    props: SearchProps,
  ) => Promise<ReactNode>;
  const node = await component({ searchParams: Promise.resolve({ q }) });
  return render(node as ReactElement);
}

const result = (id: string, slug: string, title: string, similarity = 0.8) => ({
  id,
  slug,
  title,
  summary: `${title} summary`,
  published_at: new Date("2026-11-30T00:00:00.000Z"),
  similarity,
});

describe("BlogSearchPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.searchPublishedArticles.mockResolvedValue([]);
  });

  it("sets a canonical URL, og:url and noindex robots metadata", async () => {
    const metadata = await generateMetadata();

    expect(metadata).toMatchObject({
      title: "Search the Tech Journal | Maged Hanafy",
      description: expect.stringContaining("by meaning"),
      alternates: { canonical: "/blog/search" },
      openGraph: { url: "/blog/search" },
      robots: { index: false, follow: true },
    });
  });

  it("shows the search form without querying for an empty query", async () => {
    await renderContent();

    expect(
      screen.getByRole("heading", { name: "Find the idea you have in mind." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all articles" }),
    ).toHaveAttribute("href", "/blog");
    expect(mocks.searchPublishedArticles).not.toHaveBeenCalled();
  });

  it("treats a repeated query parameter as no query", async () => {
    await renderContent(["first", "second"]);

    expect(mocks.searchPublishedArticles).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("warns about an over-limit query and skips the search", async () => {
    await renderContent(`  ${"x".repeat(301)}  `);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please keep your search under 300 characters.",
    );
    expect(screen.getByRole("searchbox")).toHaveValue("x".repeat(301));
    expect(mocks.searchPublishedArticles).not.toHaveBeenCalled();
  });

  it("renders matching articles and the trimmed query", async () => {
    mocks.searchPublishedArticles.mockResolvedValue([
      result("a-1", "one", "First result"),
      result("a-2", "two", "Second result"),
    ]);

    await renderContent("  runtime  ");

    expect(mocks.searchPublishedArticles).toHaveBeenCalledWith("runtime");
    expect(
      screen.getByText("2 articles matching “runtime”"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "First result" })).toHaveAttribute(
      "href",
      "/blog/one",
    );
    expect(screen.getByRole("link", { name: "Second result" })).toHaveAttribute(
      "href",
      "/blog/two",
    );
  });

  it("labels results by their relevance", async () => {
    mocks.searchPublishedArticles.mockResolvedValue([
      result("a-1", "one", "First result", 0.6),
      result("a-2", "two", "Second result", 0.3),
    ]);

    await renderContent("runtime");

    expect(screen.getByText("Strong match")).toBeInTheDocument();
    expect(screen.getByText("Weak match")).toBeInTheDocument();
  });

  it("shows the similarity score alongside the relevance label", async () => {
    mocks.searchPublishedArticles.mockResolvedValue([
      result("a-1", "one", "First result", 0.456),
    ]);

    await renderContent("runtime");

    expect(screen.getByText("Possible match")).toBeInTheDocument();
    expect(screen.getByText("· 0.46")).toBeInTheDocument();
  });

  it("shows a friendly message when the search service fails", async () => {
    mocks.searchPublishedArticles.mockRejectedValue(new Error("service down"));

    await renderContent("runtime");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Search is temporarily unavailable",
    );
    expect(screen.queryByText(/articles matching/)).not.toBeInTheDocument();
  });

  it("uses singular wording for one result", async () => {
    mocks.searchPublishedArticles.mockResolvedValue([
      result("a-1", "one", "One result"),
    ]);

    await renderContent("runtime");

    expect(
      screen.getByText("1 article matching “runtime”"),
    ).toBeInTheDocument();
  });

  it("explains when there are no close matches", async () => {
    await renderContent("runtime");

    expect(
      screen.getByRole("heading", { name: "No close matches yet." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Only published articles are included/),
    ).toBeInTheDocument();
  });

  it("provides a loading fallback", () => {
    const fallback = suspenseFor(Promise.resolve({})).props
      .fallback as ReactElement<{
      children: ReactNode;
    }>;

    expect(fallback.type).toBeInstanceOf(Function);
    const rendered = render(fallback);
    expect(rendered.getByText("Loading search…")).toBeInTheDocument();
    expect(rendered.container.querySelectorAll(".card")).toHaveLength(5);
    expect(rendered.container.querySelectorAll(".relevanceBar")).toHaveLength(
      5,
    );
  });
});
