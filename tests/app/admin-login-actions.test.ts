import { beforeEach, describe, expect, it, vi } from "vitest";
import { loginAdmin } from "@/app/admin/login/actions";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    redirect: vi.fn(() => {
      throw new Error("NEXT_REDIRECT");
    }),
    createClient: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createClient,
}));

function form(
  email: unknown = "admin@example.com",
  password: unknown = "secret",
) {
  const formData = new FormData();
  formData.set("email", String(email));
  formData.set("password", String(password));
  return formData;
}

const previousState = { error: null };

describe("loginAdmin", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAIL = "admin@example.com";
    mocks.redirect.mockClear();
    mocks.createClient.mockReset();
    mocks.signIn.mockReset();
    mocks.signOut.mockReset();
    mocks.createClient.mockResolvedValue({
      auth: { signInWithPassword: mocks.signIn, signOut: mocks.signOut },
    });
    mocks.signIn.mockResolvedValue({
      data: { user: { email: "admin@example.com" } },
      error: null,
    });
    mocks.signOut.mockResolvedValue({ error: null });
  });

  it("rejects missing, blank, or oversized credentials before contacting Supabase", async () => {
    const invalidForms = [
      form(""),
      form("admin@example.com", ""),
      form("   ", "secret"),
      form("a".repeat(255), "secret"),
      form("admin@example.com", "p".repeat(1025)),
    ];

    for (const formData of invalidForms) {
      await expect(loginAdmin(previousState, formData)).resolves.toEqual({
        error: "Enter a valid email address and password.",
      });
    }

    const nonStringForm = new FormData();
    nonStringForm.set("email", new File(["x"], "email.txt"));
    nonStringForm.set("password", "secret");
    await expect(loginAdmin(previousState, nonStringForm)).resolves.toEqual({
      error: "Enter a valid email address and password.",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("returns a generic error for rejected credentials", async () => {
    mocks.signIn.mockResolvedValue({
      data: { user: null },
      error: { message: "Invalid login credentials" },
    });

    await expect(
      loginAdmin(previousState, form("admin@example.com", "wrong")),
    ).resolves.toEqual({ error: "Email or password is incorrect." });
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("signs out a non-admin account instead of granting access", async () => {
    mocks.signIn.mockResolvedValue({
      data: { user: { email: "guest@example.com" } },
      error: null,
    });

    await expect(
      loginAdmin(previousState, form("guest@example.com", "secret")),
    ).resolves.toEqual({ error: "Email or password is incorrect." });
    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("throws when a non-admin session cannot be cleared", async () => {
    const cause = { message: "sign out failed" };
    mocks.signIn.mockResolvedValue({
      data: { user: { email: "guest@example.com" } },
      error: null,
    });
    mocks.signOut.mockResolvedValue({ error: cause });

    await expect(
      loginAdmin(previousState, form("guest@example.com", "secret")),
    ).rejects.toMatchObject({
      message: "Could not clear the non-admin Supabase session",
      cause,
    });
  });

  it("signs the configured admin in and redirects to the dashboard", async () => {
    await expect(
      loginAdmin(previousState, form("  ADMIN@Example.com  ", "secret")),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(mocks.signIn).toHaveBeenCalledWith({
      email: "ADMIN@Example.com",
      password: "secret",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("/admin");
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
