import { type ReactElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLoginPage, { metadata } from "@/app/admin/login/page";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    getAdminUser: vi.fn(),
    redirect: vi.fn(() => {
      throw new Error("NEXT_REDIRECT");
    }),
    loginAdmin: vi.fn(),
  },
}));

vi.mock("@/lib/admin", () => ({ getAdminUser: mocks.getAdminUser }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/app/admin/login/actions", () => ({ loginAdmin: mocks.loginAdmin }));

function suspense() {
  return AdminLoginPage() as ReactElement<{
    children: ReactElement;
    fallback: ReactNode;
  }>;
}

async function renderContent() {
  const component = suspense().props.children.type as () => Promise<ReactNode>;
  const node = await component();
  return render(node as ReactElement);
}

describe("AdminLoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAdminUser.mockResolvedValue(null);
  });

  it("marks the sign-in page as private in its metadata", () => {
    expect(metadata.title).toBe("Admin sign in | Tech Journal");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("redirects an already authenticated admin to the dashboard", async () => {
    mocks.getAdminUser.mockResolvedValue({ email: "admin@example.com" });

    const component = suspense().props.children
      .type as () => Promise<ReactNode>;
    await expect(component()).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/admin");
  });

  it("renders the credential form for unauthenticated visitors", async () => {
    await renderContent();

    expect(
      screen.getByRole("heading", { name: "Sign in to review drafts" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(
      screen.getByText(/Only the configured administrator account/),
    ).toBeInTheDocument();
  });

  it("shows a checking state while authentication is resolved", () => {
    render(suspense().props.fallback as ReactElement);

    expect(
      screen.getByText("Checking administrator access…"),
    ).toBeInTheDocument();
  });
});
