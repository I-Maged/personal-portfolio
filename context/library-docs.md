# Library Docs

Pin versions in package.json. Check each library's current docs before use; versions below are intentionally unspecified.

| Library | Purpose | Notes |
|---|---|---|
| next | Framework | App Router, Server Components, route handlers |
| react / react-dom | UI | |
| typescript | Types | strict mode |
| vitest | Test runner | `vitest.config.ts`, jsdom environment for components |
| @vitejs/plugin-react | JSX in Vitest | |
| jsdom | DOM for tests | |
| @testing-library/react | Component tests | |
| @testing-library/jest-dom | DOM matchers | register in setup file |
| @testing-library/user-event | User interaction | |
| pg (or drizzle/prisma) | Postgres access | choose one in Phase 2 and record it here |
| rss-parser | Read RSS feeds | Phase 3 |
| zod | Validate agent output and inputs | |
| markdown renderer (e.g. react-markdown) | Render article body | Phase 2 |
| LLM SDK (provider TBD) | Agent selection and drafting | record choice here |
| tsx | Run TS scripts | scripts/ |
| eslint, prettier | Lint and format | |

## Vitest setup reminder
- `environment: "jsdom"`, `globals: true` (optional), `setupFiles: ["./vitest.setup.ts"]`.
- CSS Modules work in Vitest; set `css.modules.classNameStrategy: "non-scoped"` if you need stable class names (prefer role queries instead).
- Next.js server-only modules may need mocking.

Update this file whenever a library is added or replaced.
