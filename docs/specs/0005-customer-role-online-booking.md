# 0005. Customer role with self registration and instant online tickets

**Date**: 2026-11-30
**Status**: Accepted

## Summary

The system gets a third role, **Customer** (the "User" in the course brief), next to Admin and Ticket Seller. Customers create their own account, search trips, pick a seat, and get their ticket straight away, then see all their trips in one place. Online bookings live in the same bookings table as counter sales, so sellers see the seat taken at once and Admin reports show them as "Online" sales. This spec extends the data model (spec 0002) and the role rules (spec 0004).

## Context

The DIT205 brief's example storyboard has three roles: Admin, Staff, and User, where the User browses and places an order. The app had two (Admin and Ticket Seller). The engineer chose: roles Admin, Ticket Seller, Customer; customers self register; online bookings issue the ticket instantly (no pending state, so no cancellation flow). There is no real payment provider (online payment stays deferred); an online booking is recorded with payment method "Online".

## Requirements

**User stories**:
- As a customer, I want to create an account so that I can book trips myself.
- As a customer, I want to search trips, pick a seat, and get my ticket immediately.
- As a customer, I want to see my trips and open each ticket.
- As a Ticket Seller, I want seats booked online to show as taken so that I never sell them twice.
- As an Admin, I want online sales in my reports and customers in user management.

**Acceptance criteria**:
- **AC-1**: `/register` creates a Customer account (full name, email, phone, password of 8+ characters, confirm password), logs the customer in, and lands on `/customer`. A duplicate email shows "An account with this email already exists." The login page links to it.
- **AC-2**: Customers log in on the same `/login` page and land on `/customer`; logout works as for other roles.
- **AC-3**: A Customer opening `/admin/*` or `/seller/*` gets the Access denied page (403); Admin or Seller opening `/customer/*` is redirected to their own dashboard; logged out visitors to `/customer/*` are sent to login.
- **AC-4**: A Customer can search upcoming trips (same filters and results as the Seller search) and open a trip to book.
- **AC-5**: Booking as a Customer: pick a free seat on the seat map, passenger name and phone are prefilled from the account (editable), confirm → one transaction saves the booking with `customer_id` = the customer, `seller_id` empty, `payment_method` = `online`, fare copied from the schedule, AND issues the ticket; the customer lands on the ticket page.
- **AC-6**: Double booking, a cancelled trip, a departed trip, and an out of range seat are rejected exactly as for sellers (409 / 400).
- **AC-7**: `/customer/bookings` lists only the customer's own bookings; opening another customer's or a seller's booking returns 404; the customer dashboard shows their upcoming trips.
- **AC-8**: APIs: customers may `GET /api/schedules/search`, `POST /api/bookings`, `GET /api/bookings` (own only), `GET /api/bookings/:id` and `/ticket` (own only). Customers get 403 on users, buses, routes, schedules writes, and on issuing tickets for other bookings.
- **AC-9**: Seller seat maps and seats left counts include online bookings. Admin reports and dashboard include online bookings, labelled "Online" in the seller column and as their own row in "Sales by seller"; seller "My sales" excludes them.
- **AC-10**: Admin User Management can create, edit, and disable Customer accounts (role option "Customer"), and shows the phone column.
- **AC-11**: The seed adds a Customer `customer@example.com` / `Customer@123` with one online booking and its ticket.

## Options considered

### Option 1: Customer is a user role; online bookings share the bookings table (chosen)
**Pros**: one seat uniqueness rule for both channels; reports need no union; reuses login, JWT, and RBAC.
**Cons**: `seller_id` becomes nullable; queries must label online rows.

### Option 2: Separate customers table and online_bookings table
**Pros**: channels fully separated.
**Cons**: two seat tables means double booking across channels is possible unless every write checks both; duplicated login code.

## Decision

**Chosen option**: Option 1: add `customer` to `users.role`, add `users.phone`, add `bookings.customer_id` (nullable FK), make `bookings.seller_id` nullable, add `online` to `bookings.payment_method`. Online bookings auto issue their ticket in the same transaction, with `tickets.issued_by` = the customer.

## Rationale

Keeping every booking in one table keeps the database level double booking guard (unique `schedule_id, seat_number`) valid across counter and online sales, which is the invariant that matters most. Reusing the users table and JWT session means the customer role is one more value in the existing role checks rather than a second auth system. Instant tickets were chosen by the engineer; without a pending state there is nothing to cancel, so cancellation stays deferred.

## Feature design

**Data model changes** (spec 0002 tables):
| Table | Change |
|---|---|
| `users` | `role` ENUM('admin','seller','customer'); new `phone` VARCHAR(20) NULL |
| `bookings` | `seller_id` now NULL (NULL = online); new `customer_id` INT UNSIGNED NULL FK → users ON DELETE RESTRICT, INDEX (customer_id, created_at); `payment_method` ENUM adds 'online' |
| `tickets` | unchanged; `issued_by` = customer id for online tickets |

Invariant: every booking has exactly one of `seller_id` (counter) or `customer_id` (online) set (app enforced).

**API surface**:
| Endpoint | Method | Inputs | Output | Auth | Errors |
|---|---|---|---|---|---|
| `/api/auth/register` | POST | full_name, email, phone, password, confirm_password | `{ user, redirectTo: "/customer" }` + session cookie | public | 400, 409 duplicate email |
| `/api/bookings` | POST | schedule_id, seat_number, customer_name, customer_phone, customer_email? (payment_method ignored for customers) | `{ id, ticket_id }` | seller, customer | 400, 404, 409 |
| `/api/bookings` | GET | from?, to?, seller? | own rows for seller/customer, all for admin | admin, seller, customer | 401 |
| `/api/bookings/:id`, `/ticket` | GET | id | booking / ticket | admin any, seller own counter, customer own online | 404 |
| `/api/schedules/search` | GET | origin, destination, date | schedules | admin, seller, customer | 401 |

**Pages**: `/register`; `/customer` (dashboard: upcoming trips, past trips count, search CTA); `/customer/search`; `/customer/book/[scheduleId]`; `/customer/bookings`; `/customer/bookings/[id]` (boarding pass + print). Customer menu: Dashboard, Search trips, My trips.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Register | role | always `customer` (never from input) |
| Online booking | customer_id, issued_by | logged in user's id (DB checked session) |
| Online booking | payment_method | constant `online` |
| Online booking | fare_paid | `schedules.fare` in the booking transaction |
| Online booking | prefilled passenger name / phone / email | the customer's `users` row |
| Reports seller column | "Online" | `seller_id IS NULL` |

**Role rules** (adds a column to spec 0004's table):
| Resource | Admin | Seller | Customer |
|---|---|---|---|
| Users | full CRUD | denied | denied (register self only) |
| Buses, routes | full CRUD | read | denied |
| Schedules | full CRUD | read / search | search |
| Bookings | read all | create counter, read own | create online, read own |
| Tickets | read all | issue own counter | auto issued, read own |
| Reports | all incl. online | own counter sales | none |

**Critical test scenarios**: register then book then ticket (AC-1, AC-5); customer on `/admin/users` → 403 (AC-3); seller seat map shows a seat taken online (AC-9); customer opens a seller booking → 404 (AC-7).

## Build plan

1. Update `database/bus_booking.sql` (role, phone, customer_id, nullable seller_id, `online` payment, seed customer + online booking), satisfies **AC-11**.
2. Register API and page; customer area in proxy and layouts; role helpers, satisfies **AC-1**, **AC-2**, **AC-3**.
3. Customer search, booking with auto ticket, my trips, ticket page; shared search and booking components, satisfies **AC-4** to **AC-8**.
4. Online rows in reports, dashboards, seller seat maps; Customer option and phone in User Management, satisfies **AC-9**, **AC-10**.

## Consequences

- **Easier**: the storyboard's three role workflow; one booking table for all channels.
- **Harder**: every booking query must treat `seller_id IS NULL` as "Online".
- **Watch**: no real payment; "Online" bookings count as paid revenue. Real online payment remains deferred (GA).
