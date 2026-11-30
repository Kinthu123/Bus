# 0004. JWT cookie login with database checked role access

**Date**: 2026-11-30
**Status**: Accepted

> Extended by [spec 0005](0005-customer-role-online-booking.md): a third role, Customer, with its own `/customer` area and a Customer column in the role rules table.

## Summary

Staff log in with email and password. The server checks the bcrypt hash, then gives the browser a signed token (a JWT) in a cookie the page's JavaScript cannot read, valid for one 8 hour shift. A guard in front of the pages sends logged out visitors to the login page, and every page and API call also rechecks the user in the database, so disabling a user or changing their role takes effect immediately. A Seller who tries an Admin page or API gets "Access denied".

## Context

The course requires JWT authentication and role based access control for two roles. Spec 0001 fixed the tools (`jose` for JWT, `bcryptjs` for hashes, an httpOnly cookie, the Next 16 `proxy` file for page guards, a role check in every API handler). Spec 0002 fixed the `users` table (`role`, `is_active`). The demo storyboard has a security scene: Admin allowed into User Management, Seller denied; Seller cannot delete a bus; logged out user redirected to login; unauthorized API requests rejected.

## Requirements

**User stories**:
- As a staff member, I want to log in with my email and password so that I reach my role's dashboard.
- As a staff member, I want to log out so that the next person at the counter cannot use my session.
- As an Admin, I want a disabled user or a changed role to take effect at once so that access matches what I set.
- As the instructor, I want direct API calls without the right role to be rejected so that security is real, not just hidden buttons.

**Acceptance criteria**:
- **AC-1**: Logging in with valid credentials of an active user sets the session cookie and redirects Admin to `/admin` and Seller to `/seller` (or to the `next` page they were sent from, if it belongs to their role).
- **AC-2**: Wrong email or wrong password shows "Invalid email or password" with no hint which was wrong; correct password on a disabled account shows "Your account is disabled. Contact an admin."; the response never sets a cookie.
- **AC-3**: Logout (button in the sidebar) clears the cookie and lands on `/login`; pressing Back afterwards and reloading a protected page redirects to `/login`.
- **AC-4**: A logged out visit to any `/admin/*` or `/seller/*` page redirects to `/login?next=<that path>`.
- **AC-5**: A Seller opening any `/admin/*` page sees an "Access denied" page (HTTP 403) with a link back to their dashboard; an Admin opening `/seller/*` is redirected to `/admin` (Admins do not sell).
- **AC-6**: Every `/api/*` route except `/api/auth/login` and `/api/health` returns 401 `{ "error": "Not logged in" }` without a valid session and 403 `{ "error": "Access denied" }` when the role is not allowed.
- **AC-7**: After Admin disables a user or changes their role, that user's very next page load or API call reflects it (disabled → treated as logged out and sent to `/login`; role change → new role's rules apply).
- **AC-8**: The session expires 8 hours after login; an expired or tampered token is treated as logged out.
- **AC-9**: A logged in user visiting `/login` or `/` is redirected to their dashboard; a logged out visitor to `/` goes to `/login`.

## Options considered

### Option 1: JWT in httpOnly cookie, proxy checks the token, handlers recheck the database (chosen)
**Pros**: meets the JWT requirement; immediate revocation; the proxy stays fast (no DB call there).
**Cons**: one small DB query per request.

### Option 2: JWT only, trust it until it expires
**Pros**: no DB lookup per request.
**Cons**: a disabled user keeps access for up to 8 hours, which you ruled out.

### Option 3: Server side sessions table
**Pros**: easy revocation.
**Cons**: not JWT, which the course requires.

## Decision

**Chosen option**: Option 1: JWT in an httpOnly cookie, verified in `src/proxy.ts` for page routing, and rechecked against the `users` table in every page and API handler.

**Implementation skills**: `nextjs-app-router-patterns` (`wshobson/agents`, `.claude/skills/nextjs-app-router-patterns/`)

## Rationale

The proxy runs before every page and is the natural place to redirect logged out users, but it should not hit the database (Next.js recommends keeping it light), so it only verifies the signature and expiry. The authoritative check is in the server code that reads or writes data, where one indexed primary key lookup per request is negligible at this scale and buys immediate revocation. A generic error on failed login avoids telling an attacker which emails exist; no lockout keeps the demo safe, at the cost of no brute force throttling (acceptable for an internal staff tool with strong test passwords). The runner up for revocation was a token version column, rejected as more moving parts than a direct lookup.

## Feature design

**Session token**:
- Cookie name `busgo_session`; `httpOnly`, `sameSite: "lax"`, `path: "/"`, `secure` when `NODE_ENV === "production"`, `maxAge` 8 hours.
- JWT: HS256 signed with `JWT_SECRET` via `jose`; claims `sub` (user id as string), `role`, `name`, `iat`, `exp` (iat + 8 h).

**Modules**:
- `src/lib/session.ts` (edge safe, no DB): `signSession(user)`, `verifySession(token)` returning the claims or `null`.
- `src/lib/auth.ts` (server only): `getCurrentUser()` reads the cookie, verifies it, loads the user by id from the DB, returns `PublicUser` only if `is_active = 1`, else `null`. `requirePageUser(roles)` for pages (redirects to `/login` when null, renders the 403 page when the role is wrong). `requireApiUser(roles)` for route handlers (throws an API error that becomes 401 or 403).
- `src/lib/api.ts`: `apiError(status, message)`, a `withErrors` wrapper that turns thrown API errors and zod errors into `{ error }` JSON (400 for validation, with field messages) and logs unexpected errors as 500 "Something went wrong".
- `src/proxy.ts`: matcher `/`, `/login`, `/admin/:path*`, `/seller/:path*`. Applies AC-4, AC-5 (by the token's role claim), AC-9. The page level DB recheck (AC-7) still runs in the layouts.

**API surface**:
| Endpoint | Method | Inputs | Output | Auth | Errors |
|---|---|---|---|---|---|
| `/api/auth/login` | POST | `email` (email, required), `password` (string, required) | `{ user: { id, full_name, email, role }, redirectTo }` + sets cookie | public | 400 invalid input, 401 invalid credentials, 403 disabled |
| `/api/auth/logout` | POST | none | `{ ok: true }` + clears cookie | any (works even if expired) | none |
| `/api/auth/me` | GET | none | `{ user }` | logged in | 401 |

**Pages**: `/login` (split screen from spec 0003, client form posting to the API), `/forbidden` content rendered by `requirePageUser` with status 403, `/admin` and `/seller` dashboards (placeholders until the dashboards feature).

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Login | user record | `users` row by lowercase `email` |
| Login | redirect target | `next` query param if it starts with the role's prefix (`/admin` or `/seller`), else the role's dashboard |
| Every request | current user, role, active | `users` row by JWT `sub` (not the JWT's role claim) |
| Proxy redirect | role | the JWT `role` claim (routing hint only; the DB check is authoritative) |
| Session expiry | 8 hours | constant `SESSION_HOURS = 8` in `src/lib/session.ts` |
| Sidebar user name and role badge | name, role | `getCurrentUser()` in the role layout |

**Role rules** (used by every later feature's API):
| Resource | Admin | Seller |
|---|---|---|
| Users | full CRUD | denied |
| Buses, routes | full CRUD | read only |
| Schedules | full CRUD, cancel | read (search) |
| Bookings | read all | create, read own |
| Tickets | read all | issue for own bookings, read own |
| Reports | all sellers | own sales only |

**Key invariants**: password never leaves the server or appears in logs; `password_hash` never returned by any API (`PublicUser`); a request is authorized only after the DB lookup succeeds.

**Security model**: httpOnly cookie blocks JavaScript access (XSS cannot read it); `sameSite=lax` blocks cross site form posts carrying the cookie (CSRF on POST/PUT/DELETE); all writes are POST/PUT/DELETE, never GET.

**Configuration required**: `JWT_SECRET` (already listed in spec 0001, validated in `src/lib/env.ts`).

**Critical test scenarios**:
- Happy path: log in as Admin → `/admin`; log out → `/login`, verifies **AC-1**, **AC-3**.
- Failure: wrong password → generic error, no cookie, verifies **AC-2**.
- Auth: Seller opens `/admin/users` → Access denied; Seller `curl -X DELETE /api/buses/1` with their cookie → 403; no cookie → 401, verifies **AC-5**, **AC-6**.
- Revocation: disable `seller2` in the DB while logged in → next reload goes to `/login`, verifies **AC-7**.

## Build plan

1. Install `jose` and `zod`; write `src/lib/session.ts`, `src/lib/auth.ts`, `src/lib/api.ts`, satisfies **AC-6**, **AC-7**, **AC-8**.
2. Write `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, satisfies **AC-1**, **AC-2**, **AC-3**.
3. Write `src/proxy.ts` with redirects for logged out users, wrong role, `/` and `/login`, satisfies **AC-4**, **AC-5**, **AC-9**.
4. Build the login page form (in the spec 0003 split layout) and the admin and seller layouts with the app shell, logout button, and the page level DB recheck, plus the 403 page, satisfies **AC-1**, **AC-3**, **AC-5**, **AC-7**.

## Consequences

- **Easier**: every later API starts with one line, `const user = await requireApiUser(["admin"])`.
- **Harder**: no brute force throttling (accepted for this project).
- **Watch**: never trust the JWT role claim for data access; always use the DB user from `getCurrentUser()`.
