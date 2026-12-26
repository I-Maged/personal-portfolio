import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "@/generated/prisma/client";
import { probePublishedArticles } from "@/lib/blog/semantic-search";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main(): Promise<void> {
  const queries = process.argv
    .slice(2)
    .map((query) => query.trim())
    .filter((query) => query.length > 0);
  if (queries.length === 0) {
    throw new Error("Provide at least one search query as an argument");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run the search probe");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: 1,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
    }),
  });

  try {
    for (const query of queries) {
      console.log(`\n${query}`);
      const matches = await probePublishedArticles(prisma, query);
      if (matches.length === 0) {
        console.log("  (no matches)");
        continue;
      }

      for (const match of matches) {
        console.log(
          `  ${Number(match.similarity).toFixed(4)}  ${match.title} [${match.slug}]`,
        );
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`search:probe failed: ${message}`);
  process.exitCode = 1;
});
