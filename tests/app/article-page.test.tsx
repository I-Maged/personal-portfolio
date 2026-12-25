import { Children, type ReactElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArticlePage, { generateMetadata } from "@/app/blog/[slug]/page";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    getPublishedArticle: vi.fn(),
    notFound: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
    connection: vi.fn(async () => undefined),
  },
}));

vi.mock("@/lib/blog/data", () => ({
  getPublishedArticle: mocks.getPublishedArticle,
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("next/server", () => ({ connection: mocks.connection }));

type ArticlePageProps = { params: Promise<{ slug: string }> };

const article = {
  id: "a-1",
  slug: "runtime-update",
  title: "A runtime update",
  summary: "Why the update matters.",
  content: "A [release](https://example.com/release) landed. [1]",
  createdAt: new Date("2026-11-29T00:00:00.000Z"),
  publishedAt: new Date("2026-11-30T10:00:00.000Z"),
  sources: [
    { id: "s-1", title: "Release notes", url: "https://example.com/release" },
  ],
};

function suspenseFor(index: number) {
  const tree = ArticlePage({
    params: Promise.resolve({ slug: "runtime-update" }),
  }) as ReactElement<{ children: ReactNode }>;
  return Children.toArray(tree.props.children)[index] as ReactElement<{
    children: ReactElement<ArticlePageProps>;
    fallback: ReactNode;
  }>;
}

async function renderContent() {
  const suspense = suspenseFor(0);
  const component = suspense.props.children.type as (
    props: ArticlePageProps,
  ) => Promise<ReactNode>;
  const node = await component({
    params: Promise.resolve({ slug: "runtime-update" }),
  });
  return render(node as ReactElement);
}

describe("article page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPublishedArticle.mockResolvedValue(article);
  });

  describe("generateMetadata", () => {
    it("uses the article title and summary for published articles", async () => {
      const metadata = await generateMetadata({
        params: Promise.resolve({ slug: "runtime-update" }),
      });

      expect(metadata).toEqual({
        title: "A runtime update | Tech Journal",
        description: "Why the update matters.",
        alternates: { canonical: "/blog/runtime-update" },
        openGraph: {
          title: "A runtime update | Tech Journal",
          description: "Why the update matters.",
          type: "website",
          siteName: "Maged Hanafy",
          url: "/blog/runtime-update",
          images: [
            expect.objectContaining({
              url: "/opengraph-image",
              width: 1200,
              height: 630,
            }),
          ],
        },
      });
      expect(metadata.alternates?.canonical).not.toBe("/");
      expect(metadata.openGraph?.url).not.toBe("/");
      expect(mocks.getPublishedArticle).toHaveBeenCalledWith("runtime-update");
    });

    it("falls back to a not-found title", async () => {
      mocks.getPublishedArticle.mockResolvedValue(null);

      const metadata = await generateMetadata({
        params: Promise.resolve({ slug: "missing" }),
      });

      expect(metadata).toEqual({ title: "Article not found | Tech Journal" });
      expect(metadata.alternates).toBeUndefined();
      expect(metadata.openGraph).toBeUndefined();
    });
  });

  it("renders the breadcrumb, date, markdown, and source links safely", async () => {
    await renderContent();

    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toHaveTextContent("Tech Journal");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "A runtime update",
    );
    expect(screen.getByText("Why the update matters.")).toBeInTheDocument();

    const markdownLink = screen.getByRole("link", { name: "release" });
    expect(markdownLink).toHaveAttribute("href", "https://example.com/release");
    expect(markdownLink).toHaveAttribute("target", "_blank");
    expect(markdownLink).toHaveAttribute("rel", "noopener noreferrer");

    const sourceLink = screen.getByRole("link", { name: "Release notes" });
    expect(sourceLink).toHaveAttribute("target", "_blank");
    expect(sourceLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByRole("heading", { name: "Sources" }),
    ).toBeInTheDocument();
  });

  it("formats the publication date from the article", async () => {
    await renderContent();

    const expected = new Intl.DateTimeFormat("en", {
      dateStyle: "long",
    }).format(article.publishedAt);
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.getByText(expected)).toHaveAttribute(
      "datetime",
      "2026-11-30T10:00:00.000Z",
    );
  });

  it("falls back to the creation date when publication date is missing", async () => {
    mocks.getPublishedArticle.mockResolvedValue({
      ...article,
      publishedAt: null,
      sources: [],
    });

    const { container } = await renderContent();

    expect(container.querySelector("time")).toHaveAttribute(
      "datetime",
      "2026-11-29T00:00:00.000Z",
    );
    expect(screen.queryByRole("heading", { name: "Sources" })).toBeNull();
  });

  it("calls notFound for an unknown slug", async () => {
    mocks.getPublishedArticle.mockResolvedValue(null);

    const suspense = suspenseFor(0);
    const component = suspense.props.children.type as (
      props: ArticlePageProps,
    ) => Promise<ReactNode>;

    await expect(
      component({ params: Promise.resolve({ slug: "missing" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledOnce();
  });

  it("waits for the request before completing the metadata marker", async () => {
    const suspense = suspenseFor(1);
    const component = suspense.props.children.type as () => Promise<ReactNode>;

    await expect(component()).resolves.toBeNull();
    expect(mocks.connection).toHaveBeenCalledOnce();
  });

  it("provides loading fallbacks while the article loads", () => {
    expect(suspenseFor(0).props.fallback).toEqual(
      expect.objectContaining({
        props: expect.objectContaining({ children: "Loading article…" }),
      }),
    );
    expect(suspenseFor(1).props.fallback).toBeNull();
  });
});
