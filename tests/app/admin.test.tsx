import { type ReactElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { events, mocks } = vi.hoisted(() => ({
  events: [] as string[],
  mocks: {
    connection: vi.fn(),
    requireAdmin: vi.fn(),
    drafts: vi.fn(),
    runs: vi.fn(),
  },
}));

vi.mock("next/server", () => ({ connection: mocks.connection }));
vi.mock("@/lib/admin", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/blog/data", () => ({
  listAdminDrafts: mocks.drafts,
  listRecentGenerationRuns: mocks.runs,
}));
vi.mock("@/app/admin/actions", () => ({
  archiveDraft: vi.fn(),
  logoutAdmin: vi.fn(),
  publishDraft: vi.fn(),
  updateDraft: vi.fn(),
}));

import AdminPage from "@/app/admin/page";

async function renderDashboard() {
  const page = AdminPage() as ReactElement<{ children: ReactElement }>;
  const dashboard = page.props.children;
  const node = await (dashboard.type as () => Promise<ReactNode>)();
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
    mocks.runs.mockImplementation(async () => {
      events.push("runs");
      return [];
    });
  });

  it("waits for a request before loading authenticated dashboard data", async () => {
    const page = AdminPage() as ReactElement<{ children: ReactElement }>;
    const dashboard = page.props.children;

    await (dashboard.type as () => Promise<ReactNode>)();

    expect(events).toEqual(["connection", "admin", "drafts", "runs"]);
  });

  it("shows the signed-in admin and empty-state messages", async () => {
    await renderDashboard();

    expect(
      screen.getByText("Signed in as admin@example.com"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No drafts are waiting for review."),
    ).toBeInTheDocument();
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

  it("shows the loading fallback while the dashboard loads", () => {
    const page = AdminPage() as ReactElement<{
      fallback: ReactElement;
    }>;

    render(page.props.fallback);

    expect(screen.getByText("Loading the editorial desk…")).toBeInTheDocument();
  });
});
