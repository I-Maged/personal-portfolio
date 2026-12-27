# Maged Hanafy: portfolio and tech journal

My portfolio, plus a daily technology journal that selects and writes its own articles and publishes only what I approve.

Live: https://maged-i-portfolio.vercel.app

## What is in it

- **An editorial pipeline that runs daily.** A relevance gate picks one story from developer feeds, the article is written only from the extracted source text, embedded for search, and saved as a draft. Nothing publishes without a person approving it at `/admin`.
- **A public site built to be read.** Server-rendered pages, per-page canonical URLs and Open Graph metadata, a generated social card, a sitemap, and a journal paginated eight articles at a time.
- **Semantic search over the journal.** Cosine similarity against stored embeddings with a keyword fallback, so an unrelated query returns nothing rather than something close.
- **A test suite that gates every change.** The data layer, the pipeline, the routes and the components are covered by Vitest, alongside the build, type check and lint.

## Routes

| Route | What it is |
| --- | --- |
| `/` | Home |
| `/projects` | Three projects, each with what it is and the hard part |
| `/blog` | The journal, eight articles per page, with semantic search |
| `/blog/[slug]` | A single article with its sources |
| `/contact` | A form that delivers by email |
| `/admin` | The editorial desk: review, edit, publish and archive |

## Metadata and SEO

Every page sets its own canonical URL and `og:url`. The social card is generated at `/opengraph-image`, `sitemap.xml` lists every published article, and `robots.txt` disallows `/admin` and `/api`.

## Local setup

1. Install Node.js 26, the version Vercel uses for builds, though any version from 22 onwards should work. Then install dependencies:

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
| `NEXT_PUBLIC_SITE_URL`                 | Public site origin used for absolute metadata and social image URLs. Falls back to `https://` plus `VERCEL_PROJECT_PRODUCTION_URL`, then to `http://localhost:3000` for local development.      |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL used for Auth.                                                                                                                                                             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by the server-side Auth client. Never put a secret/service-role key in a `NEXT_PUBLIC_` variable.                                                                 |
| `ADMIN_EMAIL`                          | The single email address allowed into `/admin`. Create its Supabase Auth user separately.                                                                                                       |
| `RESEND_API_KEY`                       | Server-only Resend API key used by the contact form action to send messages.                                                                                                                    |
| `RESEND_FROM_EMAIL`                    | Sender address for contact form emails. Falls back to `onboarding@resend.dev` when unset.                                                                                                       |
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
| `SEARCH_MIN_SIMILARITY`                | Optional cosine-similarity cutoff for semantic search, from `0` to `1`. Defaults to `0.44`; exact keyword matches are accepted regardless of this score. Tune when changing the embedding model. |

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
  failed or stale runs can be retried. A day where the relevance gate finds no
  suitable story is recorded as `skipped` with the reason and no article.
- The default writer collects candidate stories from developer RSS/Atom feeds:
  GitHub Blog, InfoQ, The New Stack, Cloudflare Blog, and Simon Willison
  (editable in `src/lib/feeds/sources.ts`, or override with `FEED_SOURCES`).
  Feeds are fetched directly; no search API is used. A broken feed is logged and
  skipped without failing the run.
- Only items published in the last 48 hours are kept, URLs already stored in
  `article_sources` are skipped, and candidates are ranked newest first.
- A relevance gate makes one cheap model call over up to 15 candidates using an
  explicit developer beat definition: AI, software engineering, developer tools,
  infrastructure, and programming languages, excluding general news, politics,
  history, and business-only stories. It returns up to three ordered choices
  with a one-line reason, or none. If none fit, the run ends as skipped with the
  gate reason and no article.
- For the gate’s ordered choices, the item URL is fetched and readable article
  text is extracted and capped at 12,000 characters. Extraction must yield at
  least 500 characters; otherwise the next gate choice is tried, up to the top
  three. The feed summary is never used as article content.
- The writer receives the extracted source text and metadata, writes for a
  developer audience, and must state the practical consequence for people
  building software. It returns JSON `{ title, summary, content, sources }`
  citing the supplied source. Source URLs always come from the selected feed
  item, never from model output.
- Set `WRITER_PROVIDER=openrouter` to use the OpenRouter fallback for both the
  relevance gate and the writer with the same prompts. No web-search plugin is
  enabled.
- The draft, its validated source links, and its embedding are saved in one
  database transaction.
- `/api/cron/generate` allows up to 120 seconds for feed fetches, candidate
  extraction, and generation.
- Sign in at `/admin` using the Supabase Auth user whose email exactly matches
  `ADMIN_EMAIL`. Review sources and content before publishing or archiving.
- Drafts and published articles can both be edited at `/admin`. Saving an edit
  recomputes the article's embedding in the same transaction, so search stays
  accurate.
- Public listing, article pages, and semantic search include published articles
  only. Publishing is blocked if the article has no stored embedding.
- Search shows at most five results. Articles are included when either their
  embedding similarity clears the configured cutoff or their title/summary
  matches the query as keywords, so unrelated queries return no matches.

The daily run fetches public RSS/Atom feeds and article pages directly and sends
that extracted text to the configured writer model. Gemini and OpenRouter usage
are billed according to their current API pricing and limits; review those
limits before enabling the daily run.

To tune the beat or feeds without writing anything, run:

```bash
npm run feeds:preview
```

It runs the real feed fetch, 48-hour filter, dedupe, ranking, relevance gate,
and extraction path against the current env, then prints the candidate count,
gate choices and reason, extraction result with text length, or the skip reason.
It does not touch `generation_runs`, articles, or other database rows.

To also run the configured writer on the extracted source and print the draft
title, summary, and content without saving anything, run:

```bash
npm run feeds:preview -- --draft
```

## Useful commands

```bash
npm run feeds:preview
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

## Tests

`npm test` runs the Vitest suite, `npm run typecheck:tests` type-checks the test
files, and `npm run lint` runs ESLint. GitHub Actions runs those checks plus
`npm run build` on every push and pull request to `main`.
