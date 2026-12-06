import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminUser, requireAdmin } from "@/lib/admin";

const redirectError = new Error("NEXT_REDIRECT");
const { mocks } = vi.hoisted(() => ({
  mocks: {
    getUser: vi.fn(),
    createClient: vi.fn(),
    redirect: vi.fn(() => {
      throw new Error("NEXT_REDIRECT");
    }),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createClient,
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const adminUser = { id: "user-1", email: "admin@example.com" };

describe("admin authentication", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAIL = "admin@example.com";
    mocks.getUser.mockReset();
    mocks.createClient.mockReset();
    mocks.redirect.mockClear();
    mocks.createClient.mockResolvedValue({ auth: { getUser: mocks.getUser } });
  });

  describe("getAdminUser", () => {
    it("returns the signed-in user when the email matches the configured admin", async () => {
      mocks.getUser.mockResolvedValue({
        data: { user: { ...adminUser, email: "  ADMIN@Example.com " } },
        error: null,
      });

      await expect(getAdminUser()).resolves.toEqual({
        ...adminUser,
        email: "  ADMIN@Example.com ",
      });
    });

    it("returns null for a missing auth session", async () => {
      mocks.getUser.mockResolvedValue({
        data: { user: null },
        error: { name: "AuthSessionMissingError" },
      });

      await expect(getAdminUser()).resolves.toBeNull();
    });

    it("throws with the original cause for unexpected auth errors", async () => {
      const error = { name: "AuthApiError", message: "Supabase is down" };
      mocks.getUser.mockResolvedValue({ data: { user: null }, error });

      await expect(getAdminUser()).rejects.toMatchObject({
        message: "Could not verify the Supabase session",
        cause: error,
      });
    });

    it("returns null for a non-admin user or a session without a user", async () => {
      mocks.getUser.mockResolvedValue({
        data: { user: { id: "user-2", email: "guest@example.com" } },
        error: null,
      });
      await expect(getAdminUser()).resolves.toBeNull();

      mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
      await expect(getAdminUser()).resolves.toBeNull();
    });
  });

  describe("requireAdmin", () => {
    it("returns the verified admin user", async () => {
      mocks.getUser.mockResolvedValue({
        data: { user: adminUser },
        error: null,
      });

      await expect(requireAdmin()).resolves.toBe(adminUser);
      expect(mocks.redirect).not.toHaveBeenCalled();
    });

    it("redirects to the login page when there is no admin session", async () => {
      mocks.getUser.mockResolvedValue({
        data: { user: null },
        error: { name: "AuthSessionMissingError" },
      });

      await expect(requireAdmin()).rejects.toThrow(redirectError.message);
      expect(mocks.redirect).toHaveBeenCalledWith("/admin/login");
    });
  });
});
