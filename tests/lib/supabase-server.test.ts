import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    createServerClient: vi.fn(),
    cookies: vi.fn(),
    getAll: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));

type CookieOptions = {
  getAll: () => unknown;
  setAll: (
    cookiesToSet: { name: string; value: string; options?: unknown }[],
    headers?: Record<string, string>,
  ) => void;
};

function clientOptions() {
  return mocks.createServerClient.mock.calls[0]![2] as {
    cookies: CookieOptions;
  };
}

describe("createSupabaseServerClient", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
    mocks.createServerClient.mockReset();
    mocks.cookies.mockReset();
    mocks.getAll.mockReset();
    mocks.set.mockReset();
    mocks.createServerClient.mockReturnValue({ auth: {} });
    mocks.cookies.mockResolvedValue({
      getAll: mocks.getAll,
      set: mocks.set,
    });
  });

  it("requires both public Supabase credentials", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    await expect(createSupabaseServerClient()).rejects.toThrow(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required",
    );

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    await expect(createSupabaseServerClient()).rejects.toThrow(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required",
    );
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  it("bridges Next.js cookies to the Supabase server client", async () => {
    const storedCookies = [{ name: "sb-auth", value: "token" }];
    mocks.getAll.mockReturnValue(storedCookies);

    const client = await createSupabaseServerClient();

    expect(client).toBe(mocks.createServerClient.mock.results[0]!.value);
    expect(mocks.createServerClient.mock.calls[0]!.slice(0, 2)).toEqual([
      "https://project.supabase.co",
      "publishable-key",
    ]);
    expect(clientOptions().cookies.getAll()).toBe(storedCookies);
  });

  it("writes refreshed cookies back to the cookie store", async () => {
    await createSupabaseServerClient();

    clientOptions().cookies.setAll([
      { name: "sb-auth", value: "new-token", options: { path: "/" } },
    ]);

    expect(mocks.set).toHaveBeenCalledWith("sb-auth", "new-token", {
      path: "/",
    });
  });

  it("ignores only the expected read-only cookies error", async () => {
    await createSupabaseServerClient();
    const options = clientOptions().cookies;

    mocks.set.mockImplementationOnce(() => {
      throw new Error(
        "Cookies can only be modified in a Server Action or Route Handler",
      );
    });
    expect(() => options.setAll([{ name: "a", value: "b" }])).not.toThrow();

    mocks.set.mockImplementationOnce(() => {
      throw new Error("Permission denied");
    });
    expect(() => options.setAll([{ name: "a", value: "b" }])).toThrow(
      "Permission denied",
    );
  });

  it("rethrows non-Error cookie failures", async () => {
    await createSupabaseServerClient();

    mocks.set.mockImplementationOnce(() => {
      throw "string failure";
    });
    expect(() =>
      clientOptions().cookies.setAll([{ name: "a", value: "b" }]),
    ).toThrow();
  });
});
