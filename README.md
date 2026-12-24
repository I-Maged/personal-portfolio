# Maged Hanafy's portfolio and tech journal

The site includes a daily, AI-assisted technology journal. Generated articles
are saved as private drafts, reviewed in an administrator-only area, and made
public only after approval. Published articles can be searched semantically.

## Local setup

1. Install Node.js 24 and dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local` and fill in the values below.

3. Review the SQL in `prisma/migrations/20261130085000_ai_blog/migration.sql`,
   then apply the migration to your Supabase Postgres database:

   ```bash
   npm run db:migrate:deploy
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

The portfolio is available at [http://localhost:3000](http://localhost:3000),
the journal at `/blog`, and the private review page at `/admin`.

## Environment variables

| Variable                               | Purpose                                                                                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                         | Server-only Postgres connection for the Prisma runtime. Use a database role with the privileges needed by the app; the runtime must be able to manage drafts despite table RLS.                 |
| `DIRECT_URL`                           | Direct Postgres connection used by Prisma migrations.                                                                                                                                           |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL used for Auth.                                                                                                                                                             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by the server-side Auth client. Never put a secret/service-role key in a `NEXT_PUBLIC_` variable.                                                                 |
| `ADMIN_EMAIL`                          | The single email address allowed into `/admin`. Create its Supabase Auth user separately.                                                                                                       |
| `CRON_SECRET`                          | Random secret used to authenticate the scheduled generation route. Configure the same value in Vercel.                                                                                          |
| `FEED_SOURCES`                         | Optional comma-separated RSS/Atom feed URLs overriding the built-in developer feed list in `src/lib/feeds/sources.ts`. Leave blank to use the defaults.                                         |
| `WRITER_PROVIDER`                      | Article writer provider: `gemini` (default) or `openrouter` (fallback).                                                                                                                         |
| `WRITER_MODEL`                         | Gemini model id used to draft articles when `WRITER_PROVIDER=gemini`. Must start with `gemini`.                                                                                                 |
| `GEMINI_API_KEY`                       | Server-only Gemini API key used by the default writer. No search tool is enabled; drafts are written only from fetched feed article text.                                                       |
| `OPENROUTER_API_KEY`                   | Server-only OpenRouter API key used by the writer fallback and the OpenRouter embedding fallback.                                                                                               |
| `OPENROUTER_WRITER_MODEL`              | OpenRouter chat model used to draft articles only when `WRITER_PROVIDER=openrouter`. Choose a currently available model in your OpenRouter account.                                             |
| `OPENROUTER_EMBEDDING_MODEL`           | Embedding model used only when `EMBEDDING_PROVIDER=openrouter`. Keep this stable unless you plan to re-embed existing articles.                                                                 |
| `EMBEDDING_PROVIDER`                   | Embedding provider: `cloudflare` (default) or `openrouter` (fallback).                                                                                                                          |
| `EMBEDDING_MODEL`                      | Cloudflare Workers AI embedding model. Defaults to `@cf/baai/bge-m3`; ignored by the OpenRouter fallback.                                                                                       |
| `CLOUDFLARE_ACCOUNT_ID`                | Cloudflare account ID used for Workers AI embeddings.                                                                                                                                           |
| `CLOUDFLARE_API_TOKEN`                 | Cloudflare API token with Workers AI access.                                                                                                                                                    |
| `SEARCH_MIN_SIMILARITY`                | Optional cosine-similarity cutoff for semantic search, from `0` to `1`. Defaults to `0.1`; exact keyword matches are accepted regardless of this score. Tune when changing the embedding model. |

Use the Supabase database connection settings appropriate for your deployment:
the application uses a small server-side connection pool, while migrations
should use the direct database connection. Keep all database credentials and
provider secrets server-side.

Run `POST /api/admin/reembed` with `Authorization: Bearer <CRON_SECRET>` after
changing the embedding provider or model. It re-embeds every article,
regardless of status, in place.

## Daily article workflow

- Vercel calls `/api/cron/generate` daily at `10:00 UTC` (`12:00` at fixed
  GMT+2). The route requires `Authorization: Bearer <CRON_SECRET>`.
- Each UTC date is idempotent: a completed daily run is not generated twice;
  failed or stale runs can be retried.
- The default writer collects candidate stories from developer RSS/Atom feeds:
  Hacker News, GitHub Blog, InfoQ, and The New Stack (editable in
  `src/lib/feeds/sources.ts`, or override with `FEED_SOURCES`). Feeds are
  fetched directly; no search API is used. A broken feed is logged and skipped
  without failing the run.
- Only items published in the last 48 hours are kept, URLs already stored in
  `article_sources` are skipped, and candidates are ranked newest first. The
  selected feed item's title and feed name become the topic.
- For each candidate, the item URL is fetched and readable article text is
  extracted and capped at 12,000 characters. Extraction must yield at least 500
  characters; otherwise the next candidate is tried. The feed summary is never
  sent to the writer as article content.
- The writer receives the extracted source text and metadata and must return
  JSON `{ title, summary, content, sources }` citing the supplied source. Source
  URLs always come from the selected feed item, never from model output, and the
  selected item must be readable enough to write from or the run fails without
  saving a draft.
- Set `WRITER_PROVIDER=openrouter` to use the OpenRouter fallback writer with the
  same feed-grounded prompt. No web-search plugin is enabled.
- The draft, its validated source links, and its embedding are saved in one
  database transaction.
- `/api/cron/generate` allows up to 120 seconds for feed fetches, candidate
  extraction, and generation.
- Sign in at `/admin` using the Supabase Auth user whose email exactly matches
  `ADMIN_EMAIL`. Review sources and content before publishing or archiving.
- Public listing, article pages, and semantic search include published articles
  only. Publishing is blocked if the article has no stored embedding.
- Search shows at most five results. Articles are included when either their
  embedding similarity clears the configured cutoff or their title/summary
  matches the query as keywords, so unrelated queries return no matches.

The daily run fetches public RSS/Atom feeds and article pages directly and sends
that extracted text to the configured writer model. Gemini and OpenRouter usage
are billed according to their current API pricing and limits; review those
limits before enabling the daily run.

## Useful commands

```bash
npm run db:generate
npm run db:migrate:dev
npm run db:migrate:deploy
npm test
npm run lint
npm run build
```

`db:migrate:deploy` applies pending migrations to the configured database. Do
not run it against a hosted project until the migration and connection settings
have been reviewed.
