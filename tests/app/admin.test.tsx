import { type ReactElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { events, mocks } = vi.hoisted(() => ({
  events: [] as string[],
  mocks: {
    connection: vi.fn(),
    requireAdmin: vi.fn(),
    drafts: vi.fn(),
    published: vi.fn(),
    runs: vi.fn(),
  },
}));

vi.mock("next/server", () => ({ connection: mocks.connection }));
vi.mock("@/lib/admin", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/blog/data", () => ({
  listAdminDrafts: mocks.drafts,
  listAdminPublishedArticles: mocks.published,
  listRecentGenerationRuns: mocks.runs,
}));
vi.mock("@/app/admin/actions", () => ({
  archiveDraft: vi.fn(),
  logoutAdmin: vi.fn(),
  publishDraft: vi.fn(),
  updateDraft: vi.fn(),
}));

import AdminPage from "@/app/admin/page";

type DashboardElement = ReactElement<{
  user: { email: string };
}>;

async function renderDashboard() {
  const page = (await AdminPage()) as ReactElement<{
    children: DashboardElement;
  }>;
  const dashboard = page.props.children;
  const node = await (
    dashboard.type as (props: DashboardElement["props"]) => Promise<ReactNode>
  )(dashboard.props);
  return render(node as ReactElement);
}

describe("AdminPage", () => {
  beforeEach(() => {
    events.length = 0;
    mocks.connection.mockImplementation(async () => {
      events.push("connection");
    });
    mocks.requireAdmin.mockImplementation(async () => {
      events.push("admin");
      return { email: "admin@example.com" };
    });
    mocks.drafts.mockImplementation(async () => {
      events.push("drafts");
      return [];
    });
    mocks.published.mockImplementation(async () => {
      events.push("published");
      return [];
    });
    mocks.runs.mockImplementation(async () => {
      events.push("runs");
      return [];
    });
  });

  it("checks admin access before rendering the Suspense boundary", async () => {
    const page = (await AdminPage()) as ReactElement<{
      fallback: ReactElement;
      children: DashboardElement;
    }>;

    expect(events).toEqual(["admin"]);
    expect(page.props.fallback).toBeDefined();

    await (
      page.props.children.type as (
        props: DashboardElement["props"],
      ) => Promise<ReactNode>
    )(page.props.children.props);

    expect(events).toEqual([
      "admin",
      "connection",
      "drafts",
      "published",
      "runs",
    ]);
  });

  it("redirects unauthenticated visitors instead of rendering a meta refresh", async () => {
    mocks.requireAdmin.mockRejectedValue(
      new Error("NEXT_REDIRECT;replace;/admin/login;307;"),
    );

    await expect(AdminPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.connection).not.toHaveBeenCalled();
    expect(mocks.drafts).not.toHaveBeenCalled();
    expect(mocks.published).not.toHaveBeenCalled();
    expect(mocks.runs).not.toHaveBeenCalled();
  });

  it("shows the signed-in admin and empty-state messages", async () => {
    await renderDashboard();

    expect(
      screen.getByText("Signed in as admin@example.com"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No drafts are waiting for review."),
    ).toBeInTheDocument();
    expect(screen.getByText("No published articles yet.")).toBeInTheDocument();
    expect(screen.getByText("No generation runs yet.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });

  it("renders drafts with sources and publish/archive actions", async () => {
    mocks.drafts.mockResolvedValue([
      {
        id: "draft-1",
        title: "A pending draft",
        summary: "The draft summary.",
        content: "Some **markdown** content. [1]",
        sources: [
          { id: "s-1", title: "Source one", url: "https://example.com/one" },
        ],
      },
    ]);

    const { container } = await renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Drafts awaiting review (1)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "A pending draft" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The draft summary.", { selector: "p" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".draftContent")?.textContent).toContain(
      "Some markdown content. [1]",
    );
    expect(screen.getByRole("link", { name: "Source one" })).toHaveAttribute(
      "href",
      "https://example.com/one",
    );
    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Archive" })).toBeInTheDocument();
    expect(
      Array.from(
        container.querySelectorAll<HTMLInputElement>('input[name="articleId"]'),
      ).map((input) => input.value),
    ).toEqual(["draft-1", "draft-1", "draft-1"]);

    const editDisclosure = container.querySelector("details");
    expect(editDisclosure?.querySelector("summary")).toHaveTextContent(
      "Edit draft",
    );
    expect(screen.getByLabelText("Title")).toHaveValue("A pending draft");
    expect(screen.getByLabelText("Summary")).toHaveValue("The draft summary.");
    expect(screen.getByLabelText("Content")).toHaveValue(
      "Some **markdown** content. [1]",
    );
  });

  it("renders published articles with date, sources and edit disclosure but no markdown body", async () => {
    mocks.published.mockResolvedValue([
      {
        id: "published-1",
        title: "A live article",
        summary: "The live summary.",
        content: "Full **markdown** body that should stay out of the list. [1]",
        publishedAt: new Date("2026-12-25T10:00:00.000Z"),
        sources: [
          {
            id: "s-live",
            title: "Live source",
            url: "https://example.com/live",
          },
        ],
      },
    ]);

    const { container } = await renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Published articles (1)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "A live article" }),
    ).toBeInTheDocument();
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("dateTime", "2026-12-25T10:00:00.000Z");
    expect(time).toHaveTextContent("December 25, 2026");
    expect(
      screen.getByText("The live summary.", { selector: "p" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Live source" })).toHaveAttribute(
      "href",
      "https://example.com/live",
    );
    expect(container.querySelector(".draftContent")).toBeNull();
    expect(screen.getByLabelText("Title")).toHaveValue("A live article");
    expect(screen.getByLabelText("Summary")).toHaveValue("The live summary.");
    expect(screen.getByLabelText("Content")).toHaveValue(
      "Full **markdown** body that should stay out of the list. [1]",
    );
    expect(screen.getByText("Edit draft")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Publish" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Archive" }),
    ).not.toBeInTheDocument();
  });

  it("renders generation runs with their status, article, and errors", async () => {
    mocks.runs.mockResolvedValue([
      {
        id: "run-1",
        runDate: new Date("2026-11-30T10:00:00.000Z"),
        status: "failed",
        error: "The provider was unavailable",
        article: null,
      },
      {
        id: "run-2",
        runDate: new Date("2026-11-29T10:00:00.000Z"),
        status: "completed",
        error: null,
        article: { id: "a-1", title: "A finished article", slug: "finished" },
      },
    ]);

    await renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Recent generation runs" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/failed/)).toBeInTheDocument();
    expect(screen.getByText("Generation error")).toBeInTheDocument();
    expect(
      screen.getByText("The provider was unavailable"),
    ).toBeInTheDocument();
    expect(screen.getByText("A finished article")).toBeInTheDocument();
  });

  it("shows the loading fallback while the dashboard loads", async () => {
    const page = (await AdminPage()) as ReactElement<{
      fallback: ReactElement;
    }>;

    render(page.props.fallback);

    expect(screen.getByText("Loading the editorial desk…")).toBeInTheDocument();
  });
});
