import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

declare global {
  var __portfolioPrisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to access the blog database");
  }

  const adapter = new PrismaPg({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
  });

  return new PrismaClient({ adapter });
}

export const prisma =
  globalThis.__portfolioPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__portfolioPrisma = prisma;
}
