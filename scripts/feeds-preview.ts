import { config } from "dotenv";
import { Client } from "pg";
import { runFeedsPreview } from "@/lib/feeds/preview";
import { resolveFeedSources } from "@/lib/feeds/sources";
import {
  generateArticleDraft,
  selectRelevantCandidates,
} from "@/lib/writers/provider";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function loadUsedUrls(urls: string[]): Promise<ReadonlySet<string>> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to check article_sources");
  }

  const client = new Client({ connectionString });
  await client.connect();
  try {
    const result = await client.query<{ url: string }>(
      "SELECT DISTINCT url FROM public.article_sources WHERE url = ANY($1::text[])",
      [urls],
    );
    return new Set(result.rows.map((row) => row.url));
  } finally {
    await client.end();
  }
}

async function main(): Promise<void> {
  const includeDraft = process.argv.slice(2).includes("--draft");

  process.exitCode = await runFeedsPreview({
    feedSources: resolveFeedSources(),
    now: new Date(),
    loadUsedUrls,
    selectRelevantCandidates,
    includeDraft,
    generateDraft: generateArticleDraft,
  });
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`feeds:preview failed: ${message}`);
  process.exitCode = 1;
});
