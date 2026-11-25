# Code Standards

## General
- TypeScript strict. No `any`; use `unknown` and narrow.
- Small functions, one responsibility. Named exports, except Next.js page/layout files.
- Server Components by default; add `"use client"` only when state or effects are needed.
- Validate external input (RSS, agent output, form data) at the boundary.
- No secrets in code; use environment variables.

## Naming and files
- Components: PascalCase folder with `Component.tsx`, `Component.module.css`, `Component.test.tsx`, `index.ts`.
- Functions and variables: camelCase. Types: PascalCase. Constants: UPPER_SNAKE_CASE.
- Test files sit next to the code they test.

## TDD workflow
1. Red: write one failing test describing behavior.
2. Green: smallest code to pass.
3. Refactor with tests green.
- Test behavior, not implementation. Query by role and text (Testing Library), not by class name.
- Mock the network and database at the boundary. No real network in unit tests.
- Pipeline logic (dedupe, windowing, validation) is pure and tested with fixtures.
- Use `describe` per unit and `it("does X when Y")`.
- Commands: `vitest run` (CI), `vitest` (watch), `vitest run --coverage`.
- Coverage target: 80%+ on lib/ and scripts/; UI covered by behavior tests.

## Styling
- CSS Modules only. Import as `styles from "./X.module.css"`.
- Class names camelCase. Use design tokens (CSS variables), no hardcoded colors or spacing.
- No inline styles except dynamic values.

## Git
- Conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Small commits; tests and code for a step land together.

## AI/agent code rules
- Agent output is parsed into a typed schema and validated before saving.
- Every article must have at least one source URL; reject otherwise.
- Never publish automatically.
