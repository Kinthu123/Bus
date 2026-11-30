# Scope: Bus Ticket Booking System

A web app for a bus company (DIT205 final project) with three roles. Admins manage users, buses, routes, and schedules and read booking and sales reports. Ticket Sellers search schedules, book walk in customers onto a seat, issue tickets, and see their own sales. Customers register, book a seat online, and get their ticket instantly. Deployed to the cloud with a public URL so the instructor can test both roles.

**Build approach:** Tracer Bullet (get one real thread working end to end first: login, schedule, booking, ticket; then thicken each part).
**Workflow:** Alpha (after `/develop`, run `/check verify` on the real app). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· Beta`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 1 | Stack & architecture | Foundation | in-progress |
| 2 | Coding standards & tooling | Foundation | done |
| 3 | Data model | Foundation | in-progress |
| 4 | Design system & UI foundation | Foundation | in-progress |
| 5 | Login, logout & role access | Slice 1 | done |
| 6 | Schedule search | Slice 1 | done |
| 7 | Booking with seat pick | Slice 1 | done |
| 8 | Ticket issue | Slice 1 | done |
| 9 | Bus management | Slice 2 | done |
| 10 | Route management | Slice 2 | done |
| 11 | Schedule management | Slice 2 | done |
| 12 | User management | Slice 2 | done |
| 13 | Dashboards | Slice 3 | done |
| 14 | Seller booking & sales records | Slice 3 | done |
| 15 | Admin booking & sales reports | Slice 3 | done |
| 16 | Cloud deployment & submission | Slice 4 | in-progress |
| 17 | Customer role & online booking | Slice 5 | done |

## Foundations

### 1. Stack & architecture · in-progress
Record the stack the course asks for and scaffold a runnable app so every slice builds on real structure.
**Done when:** the stack is recorded in a spec, and the scaffold boots locally, talks to a local database, and passes a production build.
- [x] Decide the stack (spec): `/architect stack & architecture`
- [x] Scaffold from the decision: `/develop stack & architecture`
- [ ] Verify it: `/check verify stack & architecture` (AC-1, AC-2, AC-4 pass; AC-3 TLS to TiDB is blocked until the cloud database exists)
Spec [0001](../specs/0001-stack-architecture.md) · code in `src/`, `next.config.ts`, `.env.example`

### 2. Coding standards & tooling · done
Capture conventions from the real scaffold, then make lint and typecheck run clean.
**Done when:** root `AGENTS.md` reflects the real stack, and lint and typecheck pass.
- [x] Capture conventions + tooling choices: `/audit`
- [x] Install the tooling: `/develop tooling` (Prettier, format and typecheck scripts, env validation)
code in `AGENTS.md`, `.prettierrc.json`, `src/lib/env.ts`

### 3. Data model · in-progress
Users with roles, buses, routes, schedules, bookings (one seat each), and tickets, all in one relational database.
**Done when:** a schema script creates every table with keys and constraints, a seat cannot be booked twice on one schedule, and a seed script creates one Admin, one Seller, and sample buses, routes, and schedules.
- [x] Design it (spec): `/architect data model`
- [ ] Build it: `/develop data model`
   - [x] SQL schema: six tables, keys, constraints (AC-1, AC-3, AC-4, AC-5)
   - [x] Seed data: hashed test users, Thai routes, upcoming schedules, sample bookings (AC-6, AC-7)
   - [x] Bangkok time zone on connections + shared row types (AC-8)
   - [ ] Imported and checked in XAMPP phpMyAdmin (AC-1, AC-3, AC-4)
- [ ] Verify it: `/check verify data model` (AC-1, AC-3 to AC-8 pass on MariaDB 10.4; AC-2 TiDB import is blocked until the cloud database exists)
Spec [0002](../specs/0002-data-model.md) · code in `database/bus_booking.sql`, `src/lib/db.ts`, `src/lib/types.ts`

### 4. Design system & UI foundation · in-progress
A clean, consistent look for a staff facing back office: layout shell with role aware navigation, tables, forms, buttons, alerts.
**Done when:** `design.md` covers type, color, spacing, and components, and the shared shell, table, and form components are used by every page.
- [x] Design it (spec): `/architect design system & UI foundation`
- [x] Build it: `/develop design system & UI foundation`
   - [x] Tokens + `design.md` (AC-1)
   - [x] Base components + icons (AC-4, AC-8)
   - [x] App shell with role menus + login layout (AC-2, AC-3, AC-5)
   - [x] SeatGrid + TicketCard with print styles (AC-6, AC-7)
- [ ] Verify it: `/check verify design system & UI foundation` (AC-1 to AC-6 and AC-8 pass; AC-7 shell hides in print, but the one page print preview still needs a manual check)
Spec [0003](../specs/0003-design-system-ui-foundation.md) · code in `design.md`, `src/app/globals.css`, `src/components/`

## Slice 1: Core booking thread

### 5. Login, logout & role access · done
Email and password sign in with hashed passwords, a signed session token, and role based access for Admin and Ticket Seller.
**Done when:** each role lands on its own dashboard after login; logout returns to the login page; a logged out visit to a protected page redirects to login; a Seller calling an Admin only page or API gets access denied.
- [x] Design it (spec): `/architect login, logout & role access`
- [x] Build it: `/develop login, logout & role access`
   - [x] Session, auth, and API error helpers (AC-6, AC-7, AC-8)
   - [x] Login, logout, me APIs (AC-1, AC-2, AC-3)
   - [x] Proxy redirects (AC-4, AC-5, AC-9)
   - [x] Login form, role layouts, 403 page (AC-1, AC-3, AC-5, AC-7)
- [x] Verify it: `/check verify login, logout & role access`
Spec [0004](../specs/0004-login-logout-role-access.md) · code in `src/lib/session.ts`, `src/lib/auth.ts`, `src/proxy.ts`, `src/app/api/auth/`, `src/app/login/`

### 6. Schedule search · done
The Seller searches by departure, destination, and date and sees matching trips with time, bus, fare, and seats left.
**Done when:** a search returns only matching schedules with seats left shown; no results shows an empty state.
- [x] Build it: `/develop schedule search`
- [x] Verify it: `/check verify schedule search`
code in `src/lib/schedules.ts`, `src/app/seller/search/`, `src/app/api/schedules/search/`

### 7. Booking with seat pick · done
The Seller opens a schedule, picks a free seat number, enters customer details, and confirms.
**Done when:** taken seats cannot be picked; a confirmed booking is saved with the seller who made it; booking the same seat twice fails with a clear message.
- [x] Build it: `/develop booking with seat pick`
- [x] Verify it: `/check verify booking with seat pick`
code in `src/lib/bookings.ts`, `src/app/seller/book/`, `src/app/api/bookings/`

### 8. Ticket issue · done
After a booking, the Seller issues a ticket with a ticket number that can be shown or printed.
**Done when:** issuing creates a ticket number once per booking; the ticket page shows customer, route, date, time, bus, seat, and fare, and prints cleanly.
- [x] Build it: `/develop ticket issue`
- [x] Verify it: `/check verify ticket issue`
code in `src/components/ticket-card.tsx`, `src/app/seller/bookings/[id]/`, `src/app/api/bookings/[id]/ticket/`

## Slice 2: Admin management

### 9. Bus management · done
Admin lists, adds, edits, and deletes buses (plate number, name, type, seat count).
**Done when:** Admin can create, edit, and delete a bus; a Seller can view buses but any create, edit, or delete is denied.
- [x] Build it: `/develop bus management`
- [x] Verify it: `/check verify bus management`
code in `src/app/admin/buses/`, `src/app/seller/buses/`, `src/app/api/buses/`

### 10. Route management · done
Admin manages routes (origin, destination, distance, base fare).
**Done when:** Admin can create, edit, and delete a route; Sellers cannot change routes.
- [x] Build it: `/develop route management`
- [x] Verify it: `/check verify route management`
code in `src/app/admin/routes/`, `src/app/api/routes/`

### 11. Schedule management · done
Admin creates trips by joining a bus and a route with a departure date, time, and fare.
**Done when:** Admin can create, edit, and cancel a schedule; a new schedule shows up in the Seller's search right away.
- [x] Build it: `/develop schedule management`
- [x] Verify it: `/check verify schedule management`
code in `src/app/admin/schedules/`, `src/app/api/schedules/`

### 12. User management · done
Admin lists users, creates Ticket Seller or Admin accounts, edits them, assigns roles, and disables accounts.
**Done when:** Admin can create and edit a user and change its role; a disabled user cannot log in; a Seller opening user management gets access denied.
- [x] Build it: `/develop user management`
- [x] Verify it: `/check verify user management`
code in `src/app/admin/users/`, `src/app/api/users/`

## Slice 3: Records and reports

### 13. Dashboards · done
A landing page per role with the numbers that matter (Admin: totals for buses, routes, schedules, bookings, revenue; Seller: today's bookings and sales).
**Done when:** each dashboard shows live counts from the database for that role.
- [x] Build it: `/develop dashboards`
- [x] Verify it: `/check verify dashboards`
code in `src/app/admin/page.tsx`, `src/app/seller/page.tsx`, `src/lib/reports.ts`

### 14. Seller booking & sales records · done
The Seller sees only their own bookings and sales totals.
**Done when:** a new booking appears in the Seller's list right away; the Seller never sees another seller's bookings.
- [x] Build it: `/develop seller booking & sales records`
- [x] Verify it: `/check verify seller booking & sales records`
code in `src/app/seller/bookings/`, `src/app/seller/sales/`

### 15. Admin booking & sales reports · done
Admin sees every booking with filters by date and seller, plus revenue totals.
**Done when:** a booking a Seller just made appears in the Admin report; totals match the listed bookings.
- [x] Build it: `/develop admin booking & sales reports`
- [x] Verify it: `/check verify admin booking & sales reports`
code in `src/app/admin/reports/`, `src/app/admin/bookings/`

## Slice 4: Ship it

### 16. Cloud deployment & submission · in-progress
Deploy the app and the database to the hosts chosen in the stack spec, with secrets kept out of git, and prepare what the instructor needs.
**Done when:** the public URL works with no localhost dependency; Admin and Seller test logins work in production; a deployment guide, credentials sheet, and demo storyboard script exist.
- [x] Write the deployment guide, credentials sheet, and storyboard script (`docs/deployment.md`, `docs/submission.md`, `README.md`)
- [ ] Create TiDB Cloud cluster, import `database/bus_booking.sql` (you: needs your account)
- [ ] Push to GitHub and deploy on Vercel with the production env vars (you: needs your account)
- [ ] Verify the public URL: `/check verify cloud deployment & submission`

## Slice 5: Customer role (from the three role requirement)

### 17. Customer role & online booking · done
A third role, Customer: self registration, trip search, seat pick, and an instant ticket, with online sales flowing into seller seat maps and Admin reports.
**Done when:** a customer can register, book a seat, and open their ticket; customers are denied Admin and Seller areas; online bookings appear in Admin reports as "Online".
- [x] Design it (spec): `/architect customer role & online booking`
- [x] Build it: `/develop customer role & online booking`
   - [x] Schema + seed: customer role, phone, customer_id, online payment (AC-11)
   - [x] Register API and page, customer area and role rules (AC-1, AC-2, AC-3)
   - [x] Customer search, booking with instant ticket, my trips (AC-4 to AC-8)
   - [x] Online sales in reports, dashboards, seat maps; Customer in User Management (AC-9, AC-10)
- [x] Verify it: `/check verify customer role & online booking`
Spec [0005](../specs/0005-customer-role-online-booking.md) · code in `src/app/customer/`, `src/app/register/`, `src/app/api/auth/register/`, `src/components/trip-search.tsx`, `src/components/book-trip.tsx`, `src/components/booking-form.tsx`

## Deferred
Out of scope for the current build pass, kept so the plan stays honest.
- **Online payment**: card or QR payment at booking · needs a decision · GA
- **Booking cancellation and refunds**: Seller cancels a booking and frees the seat
- **Email or SMS ticket delivery**: send the ticket to the customer · needs a decision

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack & architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | `/architect` at spec capture | `Design it` ticked; spec linked; `Build it: /develop <feature>` + 2 to 5 milestones; `Verify it` |
| `in-progress` (building) | `/develop` | milestone sub boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | you, when you decide it is; `/sync` reconciles | boxes you ran ticked; for Alpha, after `/check verify` is the suggested point to call it done |

- **Next step** = the first unticked box.
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling).
- **Atomic build tasks live in the spec's `## Build plan`, not here.**
- **Status** `planned` → `in-progress` → `done`, plus `existing` and `dropped`.
- **Workflow** Alpha = `/check verify` after `/develop`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
