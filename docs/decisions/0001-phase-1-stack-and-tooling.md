# ADR-0001: Phase 1 stack and tooling

**Status:** Accepted (Phase 1)

## Context

Docs 02 and 05 set the stack: Next.js on Vercel, Supabase (Postgres, Auth, Storage), TypeScript, a monorepo of domain packages. Open decisions D-47 (package manager) and D-48 (design system documentation) recommended pnpm and Storybook.

## Decision

| Area | Choice | Note |
|------|--------|------|
| Framework | Next.js 16 (App Router, Turbopack), React 19 | Request interception uses `proxy.ts` (the renamed middleware). |
| Language | TypeScript 6.0, strict, `erasableSyntaxOnly` | Pinned below 6.1 for typescript-eslint support. Erasable syntax lets Node run package sources directly (the seed CLI uses Node's type stripping, no build step). |
| Monorepo | Turborepo with **npm workspaces** | pnpm was not available in the build environment; npm workspaces need no extra tooling. Internal packages are consumed as TypeScript source. Moving to pnpm later is a mechanical change. |
| Validation | zod 4 | Input validation at every service boundary. |
| Database driver | postgres.js | Works through Supabase's transaction pooler (`prepare: false`). |
| Auth | Supabase Auth through `@supabase/ssr` | Sessions in cookies, verified with `getClaims()`. |
| Styling | CSS custom properties (tokens) and CSS Modules | No Tailwind: fewer dependencies, and tenant themes need their own token sets anyway. |
| Design system docs | In-app catalogue at `/design-system` (marketing host, off in production by default) | Meets D-48's "Storybook or equivalent" without a second build toolchain. Storybook can be added if the design team needs isolated component development. |
| Tests | Vitest | Database tests use PGlite (ADR-0002). |
| Lint | ESLint 10 flat config; `eslint-config-next` for the web app | |
| CI | GitHub Actions: guards, typecheck, lint, tests, build, gitleaks | |

## Consequences

- One `npm ci` installs everything; `npm run verify` runs all local checks.
- D-47 and D-48 are answered for Phase 1 but can be revisited without touching application code.
