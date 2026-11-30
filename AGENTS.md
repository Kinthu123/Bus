# Bus Ticket Booking System (DIT205)

Web app for a bus company. Three roles: Admin (users, buses, routes, schedules, reports), Ticket Seller (counter bookings, issue tickets, own sales), and Customer (self registers, books online, instant ticket; spec 0005). Online bookings have `seller_id` NULL and `customer_id` set. Scope: `docs/scope/scope.md`.

## Stack

- **Language / Runtime**: TypeScript (strict), Node.js LTS
- **Framework**: Next.js 16 App Router (React 19), REST route handlers under `src/app/api`, `src/proxy.ts` for page guards (the old `middleware` file is renamed `proxy` in Next 16)
- **Database**: MySQL via `mysql2/promise`, plain parameterized SQL. Local: XAMPP MariaDB 10.4 (phpMyAdmin). Production: TiDB Cloud (TLS, `DB_SSL=true`). Schema + seed: `database/bus_booking.sql`
- **Key dependencies**: `mysql2`, `bcryptjs`, `jose` (JWT), `zod` (validation), Tailwind CSS 4
- **Hosting**: Vercel (production), GitHub source
- **Package manager**: npm

Source of truth: [docs/specs/0001-stack-architecture.md](docs/specs/0001-stack-architecture.md).

## Build approach

**Tracer Bullet**: get one real thread working end to end first (login, schedule search, booking, ticket), then thicken each part.

## Commands

```bash
# Install
npm install

# Database (local): start MySQL + Apache in XAMPP, then phpMyAdmin > Import > database/bus_booking.sql
# (importing again drops and recreates the database)

# Dev server (http://localhost:3000)
npm run dev

# Build / lint / typecheck
npm run build
npm run lint
npx tsc --noEmit

# Test: no test framework (Alpha workflow). Typecheck, then /check verify drives the real app.
```

## Specs

Stored in `docs/specs/`. Format: `docs/specs/NNNN-title.md`.

## Rules

- **Functional style**: plain functions and modules, no classes. Side effects (DB, cookies) stay in route handlers and `src/lib/*` data functions; formatting and validation helpers are pure.
- **Folders**: pages and API routes under `src/app` grouped by role and resource (`src/app/admin/...`, `src/app/seller/...`, `src/app/api/<resource>/...`); shared server code in `src/lib` (`db.ts`, `auth.ts`, one file per resource for queries); reusable UI in `src/components`.
- **SQL**: always parameterized through `query()` / `execute()` in `src/lib/db.ts`, never string concatenation. SQL must run on both MariaDB 10.4 and TiDB (no engine specific syntax). Schema changes go into `database/bus_booking.sql`.
- **Auth on every API**: each route handler checks the session and role itself; the proxy guard on pages is not enough.
- **Errors**: one helper returns `{ error: string }` JSON with the right status (400 bad input, 401 not logged in, 403 wrong role, 404 missing, 409 conflict). Never leak SQL errors to the client; log them with `console.error`.
- **Validation**: every API input goes through a `zod` schema; CHECK rules in SQL are repeated in the app (TiDB may not enforce CHECK).
- **Env vars**: validated at startup in one module; missing `DB_*` or `JWT_SECRET` fails fast with a clear message. `.env.local` is never committed; `.env.example` lists every variable.
- **Time**: all DATETIMEs are Bangkok local time (session `time_zone = '+07:00'`); never convert with JS `Date` timezone math.
- **Types**: TypeScript strict, no `any`. Shared row types live in `src/lib/types.ts`.
- **Accessibility**: WCAG AA baseline: every input has a label, everything works by keyboard, visible focus, sufficient contrast.
- **Rendering**: Cache Components is off (`next.config.ts`); pages read live data per request.

## Tooling

- ESLint (from create-next-app) + Prettier for formatting. Install Prettier via `/develop tooling`.
- No pre-commit hooks. No CI (Vercel builds each push).
- Commit messages use Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).

## Git

- integration: off (the engineer manages git; ask before any commit)

## Agent skills

- [vercel-react-best-practices](.claude/skills/vercel-react-best-practices/): `vercel-labs/agent-skills`, React and Next.js performance and correctness rules
- [nextjs-app-router-patterns](.claude/skills/nextjs-app-router-patterns/): `wshobson/agents`, App Router layouts, route handlers, proxy patterns
- [tailwind-design-system](.claude/skills/tailwind-design-system/): `wshobson/agents`, consistent Tailwind 4 design tokens and components
- [mysql](.claude/skills/mysql/): `planetscale/database-skills`, MySQL schema, index, and query guidance

## Context files

<!-- Nested AGENTS.md files are listed here as they are created -->

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
