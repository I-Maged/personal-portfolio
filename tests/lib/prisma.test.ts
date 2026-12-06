import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    adapter: vi.fn(function (config: unknown) {
      return { config };
    }),
    client: vi.fn(function (options: unknown) {
      return { options };
    }),
  },
}));

vi.mock("@prisma/adapter-pg", () => ({ PrismaPg: mocks.adapter }));
vi.mock("@/generated/prisma/client", () => ({ PrismaClient: mocks.client }));

type PrismaModule = typeof import("@/lib/prisma");
type GlobalWithPrisma = typeof globalThis & {
  __portfolioPrisma?: PrismaModule["prisma"];
};

describe("prisma client bootstrap", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.DATABASE_URL = "postgres://localhost:5432/portfolio";
    delete (globalThis as GlobalWithPrisma).__portfolioPrisma;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete (globalThis as GlobalWithPrisma).__portfolioPrisma;
  });

  it("requires a database connection string", async () => {
    delete process.env.DATABASE_URL;

    await expect(import("@/lib/prisma")).rejects.toThrow(
      "DATABASE_URL is required to access the blog database",
    );
    expect(mocks.adapter).not.toHaveBeenCalled();
  });

  it("configures a small pooled adapter and constructs the client", async () => {
    const { prisma } = await import("@/lib/prisma");

    expect(mocks.adapter).toHaveBeenCalledWith({
      connectionString: "postgres://localhost:5432/portfolio",
      max: 3,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
    });
    expect(mocks.client).toHaveBeenCalledWith({
      adapter: mocks.adapter.mock.results[0]!.value,
    });
    expect(prisma).toBe(mocks.client.mock.results[0]!.value);
  });

  it("reuses a cached client outside production", async () => {
    const cached = { cached: true } as unknown as PrismaModule["prisma"];
    (globalThis as GlobalWithPrisma).__portfolioPrisma = cached;

    const { prisma } = await import("@/lib/prisma");

    expect(prisma).toBe(cached);
    expect(mocks.adapter).not.toHaveBeenCalled();
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it("does not install a global singleton in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await import("@/lib/prisma");

    expect(mocks.client).toHaveBeenCalledOnce();
    expect((globalThis as GlobalWithPrisma).__portfolioPrisma).toBeUndefined();
  });
});
