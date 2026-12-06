import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    createServerClient: vi.fn(),
    getClaims: vi.fn(),
  },
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));

type ClientOptions = {
  cookies: {
    getAll: () => { name: string; value: string }[];
    setAll: (
      cookiesToSet: { name: string; value: string; options: unknown }[],
      headers: Record<string, string>,
    ) => void;
  };
};

function clientOptions() {
  return mocks.createServerClient.mock.calls[0]![2] as ClientOptions;
}

describe("proxy", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
    mocks.createServerClient.mockReset();
    mocks.getClaims.mockReset();
    mocks.getClaims.mockResolvedValue({ data: { claims: {} }, error: null });
    mocks.createServerClient.mockImplementation(() => ({
      auth: { getClaims: mocks.getClaims },
    }));
  });

  it("only runs on admin routes", () => {
    expect(config.matcher).toEqual(["/admin/:path*"]);
  });

  it("requires Supabase public credentials", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    await expect(
      proxy(new NextRequest("https://example.com/admin")),
    ).rejects.toThrow(
      "Supabase public credentials are required for admin session refresh",
    );

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    await expect(
      proxy(new NextRequest("https://example.com/admin")),
    ).rejects.toThrow(
      "Supabase public credentials are required for admin session refresh",
    );
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  it("refreshes claims and returns the response", async () => {
    const response = await proxy(new NextRequest("https://example.com/admin"));

    expect(mocks.createServerClient.mock.calls[0]!.slice(0, 2)).toEqual([
      "https://project.supabase.co",
      "publishable-key",
    ]);
    expect(mocks.getClaims).toHaveBeenCalledOnce();
    expect(response.status).toBe(200);
  });

  it("reads request cookies and copies refreshed cookies to the response", async () => {
    const request = new NextRequest("https://example.com/admin");
    request.cookies.set("sb-old", "old-token");

    mocks.getClaims.mockImplementation(async () => {
      clientOptions().cookies.setAll(
        [{ name: "sb-new", value: "new-token", options: { path: "/" } }],
        { "x-session-refreshed": "1" },
      );
      return { data: { claims: {} }, error: null };
    });

    const response = await proxy(request);

    expect(clientOptions().cookies.getAll()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "sb-old", value: "old-token" }),
      ]),
    );
    expect(request.cookies.get("sb-new")?.value).toBe("new-token");
    expect(response.cookies.get("sb-new")?.value).toBe("new-token");
    expect(response.headers.get("x-session-refreshed")).toBe("1");
  });
});
