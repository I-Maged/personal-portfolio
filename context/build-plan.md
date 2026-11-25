# Build Plan

Method: TDD. For every unit: write a failing Vitest test, make it pass with minimal code, refactor. Commit per green step.

## Phase 0: Setup
- [ ] create-next-app (TypeScript, App Router, no Tailwind)
- [ ] Install Vitest, @vitejs/plugin-react, jsdom, @testing-library/react, @testing-library/jest-dom
- [ ] vitest.config.ts, test setup file, `test` and `test:watch` scripts
- [ ] ESLint + Prettier
- [ ] styles/tokens.css and global.css
- [ ] Smoke test passes

## Phase 1: Static portfolio (no database)
- [ ] lib/projects.ts with typed data + tests for shape
- [ ] Navbar, Footer (tests then CSS module)
- [ ] layout.tsx
- [ ] Home: intro, top two projects, Contact button
- [ ] ProjectCard, Projects list page
- [ ] Project detail page: problem, stack, what I did, GitHub and demo links
- [ ] Contact page: email, LinkedIn, GitHub links (form later)
- [ ] Accessibility and responsive pass

## Phase 2: Blog (read side)
- [ ] Article types and markdown rendering
- [ ] lib/db.ts and queries (tests with a test database or mocks)
- [ ] ArticleCard, /blog list, /blog/[slug] with sources list
- [ ] Only `published` articles are shown

## Phase 3: Blog pipeline
- [ ] Schema and migrations
- [ ] collect-news.ts (RSS fetch, dedupe, 24h window) with tests on fixtures
- [ ] Agent selection step with structured output (tests on parsing and validation)
- [ ] Page-text fetch tool
- [ ] Drafting prompt: sources required, no unsourced facts
- [ ] verify-draft.ts: link check, number and quote check
- [ ] Save as draft; simple review/publish flow for the owner
- [ ] Daily cron

## Phase 4: Polish and deploy
- [ ] SEO metadata, sitemap, OG images
- [ ] Contact form route with spam protection (optional)
- [ ] Deploy (one project), env vars, cron

## Definition of done (each task)
Tests green, lint clean, styles use tokens, tracker updated.
