# 0001. Next.js monolith on MySQL (XAMPP locally, TiDB Cloud in production)

**Date**: 2026-11-30
**Status**: In Progress

## Summary

The Bus Ticket Booking System is one Next.js app written in TypeScript. The same app serves the pages and a small REST API, and talks to MySQL with plain SQL. On your laptop (and on the presentation machine) the database runs in XAMPP and is managed with phpMyAdmin. For the public URL the same code runs on Vercel and the same SQL file is loaded into TiDB Cloud, so switching is only a matter of changing the `.env` values.

## Context

This is a DIT205 final project. The course fixes most of the stack: Next.js and React for the frontend, MySQL for data, JWT for authentication, role based access control (RBAC, meaning each role gets its own set of allowed actions) for Admin and Ticket Seller, and Vercel plus TiDB Cloud for the public deployment. The instructor tests through a public URL with one login per role.

There is a second, very practical force. You present on the instructor's own machine and want to show XAMPP starting and the database in phpMyAdmin. So the database layer must work on XAMPP's MariaDB 10.4 (a MySQL compatible server) and on TiDB Cloud (MySQL 8 compatible) from one SQL file, with nothing that needs extra installs on the presentation machine beyond XAMPP and Node.js.

Scale is tiny (a handful of staff users, hundreds of bookings) and the team is one student with a deadline. The cost of a wrong call here is mainly time: an ORM, a hosted auth provider, or an extra service would add setup that has to be repeated on the presentation machine and explained in class.

## Options considered

### Option 1: Next.js + TypeScript + mysql2 plain SQL + REST route handlers + Tailwind

One Next.js App Router project. Pages render on the server. CRUD goes through `app/api/*` route handlers. Data access is `mysql2` with parameterized SQL. Auth is a JWT in an httpOnly cookie, checked in Next.js middleware and in every API handler.

**Pros**:
- Matches the course and the env var list in your brief exactly (`DB_HOST`, `DB_USERNAME`, …).
- Real SQL you can show in the presentation and import in phpMyAdmin.
- Visible REST endpoints make the "unauthorized API requests are rejected" test easy to demo.
- No native modules, so it builds the same on a Mac, a Windows lab machine, and Vercel.

**Cons**:
- You write SQL and input validation by hand.
- No automatic migrations; schema changes go into the one SQL file.

### Option 2: Next.js + Prisma ORM + Server Actions

Same framework, but Prisma owns the schema and Server Actions replace the REST API.

**Pros**:
- Typed queries, less boilerplate.

**Cons**:
- Prisma wants a single `DATABASE_URL` and its own migration flow, which fights the phpMyAdmin import story.
- Server Actions leave no visible API to demonstrate RBAC rejections against.
- Hides the SQL the course is assessing.

### Option 3: Separate Express API + React (Vite) frontend

Two deployables: an Express server and a static React app.

**Pros**:
- Clear frontend and backend split.

**Cons**:
- Two things to run on the presentation machine and two things to deploy.
- Departs from the Next.js requirement.

## Decision

**Chosen option**: Option 1: Next.js + TypeScript + mysql2 plain SQL + REST route handlers + Tailwind.

Build one Next.js (App Router, TypeScript) monolith that reads and writes MySQL through `mysql2` with parameterized SQL, exposes CRUD as REST route handlers under `app/api`, protects pages and APIs with a JWT cookie plus role checks, and runs on XAMPP locally and Vercel plus TiDB Cloud in production.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `nextjs-app-router-patterns` (`wshobson/agents`, `.claude/skills/nextjs-app-router-patterns/`) · `tailwind-design-system` (`wshobson/agents`, `.claude/skills/tailwind-design-system/`) · `mysql` (`planetscale/database-skills`, `.claude/skills/mysql/`)

## Rationale

The course and the presentation setup decide almost everything, so the job is to avoid adding anything that has to be installed, configured, or explained twice. Plain `mysql2` keeps the database a normal MySQL database that phpMyAdmin, XAMPP, and TiDB all understand, and keeps the SQL visible for marking. REST route handlers give the security tests something concrete to hit (a Seller calling `DELETE /api/buses/3` and getting 403).

A monolith is right at this size: one process, one deploy, one place to debug. Serverless on Vercel has one real tradeoff that matters here: each function invocation may open its own database connection. With a tiny user count and a small pool (`connectionLimit` around 5) this is fine, and TiDB Cloud's serverless tier is built for it.

For auth, `jose` signs and verifies the JWT because it works both in Next.js middleware (which runs on the Edge runtime) and in Node route handlers. `bcryptjs` hashes passwords because it is pure JavaScript, so there is no native build step to break on the presentation machine or on Vercel. The runner up was `jsonwebtoken` + `bcrypt`, rejected because `jsonwebtoken` does not run in middleware and `bcrypt` needs a native compile.

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| Architecture | Single Next.js monolith (pages + `app/api` route handlers + `lib/` for db, auth, validation) | One thing to run, deploy, and present. |
| Language | TypeScript (strict) | Catches mistakes before running; default for new Next.js apps. |
| Framework | Next.js, latest stable, App Router, React | Required by the course; server components keep data fetching simple. |
| Styling | Tailwind CSS (the version create-next-app installs) | Fast, consistent back office UI. |
| Primary DB (local) | XAMPP MariaDB 10.4, managed in phpMyAdmin, database `bus_booking` | What you present from; already installed. |
| Primary DB (production) | TiDB Cloud (Serverless / Starter tier), TLS required | Course requirement; MySQL compatible, free tier. |
| DB access | `mysql2/promise` connection pool, parameterized SQL only, one shared pool module | Plain SQL works on both servers; parameters block SQL injection. |
| Schema and seed | One file `database/bus_booking.sql`: creates database, tables, constraints, seed data | Import in phpMyAdmin on any machine; paste into TiDB's SQL editor for production. |
| SQL compatibility rule | InnoDB, `utf8mb4`, `AUTO_INCREMENT` ints, `DECIMAL` money, `DATETIME`, foreign keys; no MySQL 8 only or MariaDB only syntax | The same file must run on MariaDB 10.4 and TiDB. |
| Auth | Email + password; `bcryptjs` hashes (cost 10); JWT signed with `jose` (HS256, 8 hour expiry) in an httpOnly, SameSite=Lax cookie (`Secure` in production) | Course asks for JWT; works in middleware and route handlers. |
| Authorization | Role column on users (`admin`, `seller`); middleware gates page routes by role; every API handler checks the role again | Two layers so a direct API call cannot skip the page guard. |
| API shape | REST JSON under `/api/*` (GET, POST, PUT, DELETE); 401 when not logged in, 403 when wrong role, 400 on bad input, 409 on conflicts | Matches the CRUD and security tests in the storyboard. |
| Validation | `zod` schemas on every API input | Small, typed, one place per resource. |
| Hosting (production) | Vercel, imported from a GitHub repository | Course requirement; zero config for Next.js. |
| Observability | `console.error` server logs (visible in Vercel logs and the local terminal) | Enough for a class project; no extra service. |
| Package manager | npm | Already installed; nothing extra on the presentation machine. |

**Configuration required** (in `.env.local` locally, Vercel project settings in production; `.env.local` is gitignored and a `.env.example` is committed):
- `DB_HOST`: database host (`127.0.0.1` for XAMPP, the TiDB gateway host in production)
- `DB_PORT`: `3306` for XAMPP, `4000` for TiDB
- `DB_USERNAME`: `root` for XAMPP (default has no password), the TiDB user in production
- `DB_PASSWORD`: empty for default XAMPP, the TiDB password in production
- `DB_DATABASE`: `bus_booking`
- `DB_SSL`: `false` locally, `true` for TiDB (turns on TLS in the pool)
- `JWT_SECRET`: a long random string, different per environment

**Light acceptance criteria for the scaffold** (checked when `/develop stack & architecture` runs):
- **AC-1**: `npm run dev` starts the app, and a health route reports a successful database query against XAMPP.
- **AC-2**: `npm run build` passes with TypeScript strict on.
- **AC-3**: setting `DB_SSL=true` with TiDB credentials connects over TLS with no code change.
- **AC-4**: no secret is committed; `.env.example` lists every variable above.

## Consequences

- **Easier**: the same SQL file sets up any machine; the database is inspectable in phpMyAdmin during the demo; every page and API follows one pattern.
- **Harder**: schema changes mean editing `database/bus_booking.sql` and importing again (drop and recreate is fine for this project). Input validation and SQL are hand written.
- **Watch**: Vercel serverless functions each hold their own small pool; keep `connectionLimit` low. TiDB requires TLS, so production must set `DB_SSL=true`.
- **Presentation machine needs**: XAMPP (MySQL started), Node.js LTS, the project folder with `node_modules` (or run `npm install` beforehand, since lab Wi Fi may be slow), and a `.env.local` pointing at XAMPP.

## Follow-up

- `/audit` should record the four installed Agent Skills in root `AGENTS.md` under `## Agent skills`.
- Spec for the data model (scope feature 3) decides the tables; the scaffold only proves the connection.
- Spec for login, logout & role access (scope feature 5) settles session details beyond what this stack row fixes (logout, disabled accounts, redirect rules).
