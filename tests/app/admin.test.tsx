import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { events } = vi.hoisted(() => ({ events: [] as string[] }));

vi.mock("next/server", () => ({
  connection: vi.fn(async () => {
    events.push("connection");
  }),
}));

vi.mock("@/lib/admin", () => ({
  requireAdmin: vi.fn(async () => {
    events.push("admin");
    return { email: "admin@example.com" };
  }),
}));

vi.mock("@/lib/blog/data", () => ({
  listAdminDrafts: vi.fn(async () => {
    events.push("drafts");
    return [];
  }),
  listRecentGenerationRuns: vi.fn(async () => {
    events.push("runs");
    return [];
  }),
}));

vi.mock("@/app/admin/actions", () => ({
  archiveDraft: vi.fn(),
  logoutAdmin: vi.fn(),
  publishDraft: vi.fn(),
}));

import AdminPage from "@/app/admin/page";

describe("AdminPage", () => {
  beforeEach(() => {
    events.length = 0;
  });

  it("waits for a request before loading authenticated dashboard data", async () => {
    const page = AdminPage() as ReactElement<{ children: ReactElement }>;
    const dashboard = page.props.children;

    await (dashboard.type as () => Promise<ReactNode>)();

    expect(events).toEqual(["connection", "admin", "drafts", "runs"]);
  });
});
