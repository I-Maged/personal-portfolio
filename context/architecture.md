# Architecture

## Overview
Personal portfolio site (Home, Projects, Blog, Contact) built with Next.js App Router and TypeScript. The Blog section hosts a daily AI-written tech blog: an agent picks news, writes a draft with cited sources, and the owner reviews and publishes by hand.

## Stack
- Next.js (App Router), React, TypeScript (strict)
- Node.js for scripts
- PostgreSQL (SQL) for blog data, only from the blog phase onward
- CSS Modules for styling (no Tailwind, no CSS-in-JS)
- Vitest + React Testing Library for tests (TDD)

## Folder structure
```
app/
  layout.tsx            navbar + footer
  page.tsx              Home
  projects/page.tsx     all projects (cards)
  projects/[slug]/page.tsx
  blog/page.tsx         published articles list
  blog/[slug]/page.tsx  article + sources
  contact/page.tsx      email, LinkedIn, GitHub (form later)
components/             Navbar, Footer, ProjectCard, ArticleCard (each with .module.css and .test.tsx)
lib/
  projects.ts           static project data
  db.ts                 DB connection (blog phase)
  blog/                 queries, types, validators
scripts/
  collect-news.ts       fetch RSS/APIs, dedupe, store
  draft-article.ts      agent picks news and writes draft
  verify-draft.ts       automated source checks
styles/
  tokens.css            design tokens (see ui-tokens.md)
  global.css
docs/                   these context files
```

## Blog pipeline
1. Collect: Node/TS script pulls headlines and links from known RSS/APIs into Postgres.
2. Clean: dedupe by URL and title, keep last 24 hours.
3. Select: agent receives the list, picks 1-2 stories and states why.
4. Read: a tool fetches the original page text; the agent writes only from what it read.
5. Draft: title, short article, source list with links. No claim without a source.
6. Verify: every link resolves; every number and quote appears in a source. Failures send the draft back.
7. Store: save with `status = draft`.
8. Review: the owner reads and publishes. Nothing auto-publishes.
9. Render: Next.js shows `published` articles only.

## Data model (blog phase)
- `sources(id, name, feed_url)`
- `news_items(id, source_id, title, url, fetched_at, hash)`
- `articles(id, slug, title, body_md, status[draft|published], created_at, published_at)`
- `article_sources(article_id, news_item_id, url, quote?)`

## Decisions
- Single Next.js project, not a monorepo. Split into packages only if code is shared with another app.
- Blog lives inside the portfolio under `/blog`, one deploy.
- Human review is mandatory before publishing.
- Scheduled jobs (cron) run the scripts daily in the blog phase.
