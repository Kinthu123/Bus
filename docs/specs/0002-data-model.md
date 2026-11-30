# 0002. Six table relational data model for buses, schedules, bookings, and tickets

**Date**: 2026-11-30
**Status**: In Progress

> Extended by [spec 0005](0005-customer-role-online-booking.md): `users.role` adds `customer` and `users.phone`; `bookings.seller_id` is nullable, `bookings.customer_id` is added, and `payment_method` adds `online`.

## Summary

The whole system stores its data in six MySQL tables: users, buses, routes, schedules, bookings, and tickets. Customers are not a table of their own; their name and phone are saved on each booking because they are walk ins. One SQL file creates the tables and fills them with a test Admin, a test Seller, and sample Thai routes, so any machine with XAMPP (or TiDB Cloud) gets a working database in one import. The database itself blocks the two mistakes that matter most: selling the same seat twice, and deleting a bus or route that still has trips.

## Context

Every later feature (search, booking, tickets, management screens, reports) reads and writes these tables, so a wrong shape here is the most expensive thing to redo. The stack (spec 0001) fixes plain SQL through `mysql2`, one file `database/bus_booking.sql`, and compatibility with both XAMPP MariaDB 10.4 and TiDB Cloud.

The business is a bus company counter. Admins set up buses, routes, and trips. Ticket Sellers sell seats on those trips to walk in customers, take payment at the counter, and issue a ticket. Reports need to show who sold what and for how much, and those numbers must not change later if Admin edits a fare.

Two environments run in different time zones by default: XAMPP uses the laptop's clock, TiDB Cloud and Vercel use UTC. "Today's sales" must mean the same day in both.

## Requirements

**User stories**:
- As an Admin, I want buses, routes, and schedules stored with clear rules so that sellers only see valid trips.
- As a Ticket Seller, I want a seat to be mine the moment I book it so that two sellers can never sell the same seat.
- As an Admin, I want each booking to remember the price paid and who sold it so that sales reports stay accurate.
- As the student presenting, I want one SQL file that sets up the whole database so that I can import it in phpMyAdmin on any machine.

**Acceptance criteria**:
- **AC-1**: Importing `database/bus_booking.sql` in phpMyAdmin on XAMPP (MariaDB 10.4) creates database `bus_booking` with all six tables, keys, and constraints, with no errors. Importing it again drops and recreates cleanly.
- **AC-2**: The same file runs without errors in the TiDB Cloud SQL editor.
- **AC-3**: Inserting a second booking with the same `schedule_id` and `seat_number` fails with a duplicate key error.
- **AC-4**: Deleting a bus or route that any schedule references fails with a foreign key error; deleting a user that any booking, schedule, or ticket references fails the same way.
- **AC-5**: A booking cannot have more than one ticket (unique `booking_id` on tickets).
- **AC-6**: The seed creates one active Admin (`admin@example.com`) and one active Ticket Seller (`seller@example.com`) whose passwords are stored as bcrypt hashes, never plain text, and both can log in with the test passwords listed under Seed data.
- **AC-7**: The seed creates at least 4 buses, 6 routes between Thai cities, and at least 2 upcoming schedules per route (relative to the import date), plus a few sample bookings with tickets so reports are not empty on first open.
- **AC-8**: Timestamps the database fills in (`created_at`, `issued_at`) are in Bangkok time (UTC+7) on both XAMPP and TiDB.

## Options considered

### Option 1: Six tables, customer details on the booking, separate tickets table

Users, buses, routes, schedules, bookings, tickets. Seats are numbers from 1 to the bus's seat count, not rows.

**Pros**:
- Small and easy to explain; every screen maps to one table.
- Seat uniqueness is one unique key, so the database itself stops double booking.
- The "issue ticket" step is a real insert, which shows well in the demo.

**Cons**:
- A repeat customer is typed in again each time.
- The seat number upper limit (seat count) needs an app check, since a CHECK cannot look at another table.

### Option 2: Add customers and seats tables

A customers table reused across bookings, and a seats table with one row per seat per bus.

**Pros**:
- Customer history and per seat attributes (window, aisle) become possible.

**Cons**:
- Two more tables, more screens, more seed data, and seat rows to generate whenever a bus changes size. No requirement asks for any of it.

## Decision

**Chosen option**: Option 1: Six tables, customer details on the booking, separate tickets table.

Store all data in `users`, `buses`, `routes`, `schedules`, `bookings`, and `tickets`, created and seeded by one `database/bus_booking.sql` file that runs on MariaDB 10.4 and TiDB.

**Implementation skills**: `mysql` (`planetscale/database-skills`, `.claude/skills/mysql/`)

## Rationale

Walk in customers have no account and no history requirement, so a customers table would add a screen and joins for nothing. Seats as numbers keep the bus record honest (change the seat count, the seats follow) and let a single unique key on `(schedule_id, seat_number)` settle the race between two sellers at the database level, which is the only place it can be settled reliably.

Copying the fare onto the schedule (editable) and again onto the booking (`fare_paid`) is deliberate denormalization: reports reflect what was actually charged even if Admin later changes the route or schedule fare. Foreign keys with `ON DELETE RESTRICT` keep history intact and give the UI a clear error to translate into "cancel its schedules first"; the runner up was soft deletes with an `is_active` flag on buses and routes, rejected because you chose blocking with a clear message and it is simpler to demo.

Setting the session time zone to `+07:00` on every new connection makes `CURRENT_TIMESTAMP` mean Bangkok time on both servers. A numeric offset is used because named zones need time zone tables that TiDB and a fresh XAMPP may not have loaded.

## Feature design

**Data model**:

`users`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| full_name | VARCHAR(100) | required |
| email | VARCHAR(150) | required, UNIQUE, stored lowercase |
| password_hash | VARCHAR(255) | required, bcrypt |
| role | ENUM('admin','seller') | required, default 'seller' |
| is_active | TINYINT(1) | required, default 1 |
| created_at | DATETIME | default CURRENT_TIMESTAMP |
| updated_at | DATETIME | default CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |

`buses`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| plate_number | VARCHAR(20) | required, UNIQUE |
| bus_name | VARCHAR(100) | required |
| bus_type | ENUM('Standard','VIP','Sleeper') | required, default 'Standard' |
| seat_count | SMALLINT UNSIGNED | required, CHECK 1 to 60 (also validated in app) |
| created_at, updated_at | DATETIME | as users |

`routes`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| origin | VARCHAR(100) | required |
| destination | VARCHAR(100) | required, must differ from origin (app check) |
| distance_km | DECIMAL(7,1) | nullable |
| base_fare | DECIMAL(10,2) | required, ≥ 0 |
| created_at, updated_at | DATETIME | as users |
| | | UNIQUE (origin, destination) |

`schedules`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| bus_id | INT UNSIGNED | FK → buses.id, ON DELETE RESTRICT |
| route_id | INT UNSIGNED | FK → routes.id, ON DELETE RESTRICT |
| departure_at | DATETIME | required, Bangkok local time |
| arrival_at | DATETIME | nullable, after departure_at when set (app check) |
| fare | DECIMAL(10,2) | required, defaults to the route's base_fare in the app |
| status | ENUM('scheduled','cancelled') | required, default 'scheduled' |
| created_by | INT UNSIGNED | FK → users.id, ON DELETE RESTRICT |
| created_at, updated_at | DATETIME | as users |
| | | INDEX (route_id, departure_at), INDEX (bus_id, departure_at) |

`bookings`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| booking_code | VARCHAR(30) | UNIQUE, nullable until set right after insert |
| schedule_id | INT UNSIGNED | FK → schedules.id, ON DELETE RESTRICT |
| seat_number | SMALLINT UNSIGNED | required, ≥ 1 and ≤ the bus's seat_count (app check in the same transaction) |
| customer_name | VARCHAR(100) | required |
| customer_phone | VARCHAR(20) | required |
| customer_email | VARCHAR(150) | nullable |
| fare_paid | DECIMAL(10,2) | required, copied from schedules.fare at booking time |
| payment_method | ENUM('cash','card','qr') | required, default 'cash' |
| seller_id | INT UNSIGNED | FK → users.id, ON DELETE RESTRICT |
| created_at | DATETIME | default CURRENT_TIMESTAMP |
| | | **UNIQUE (schedule_id, seat_number)**, INDEX (seller_id, created_at), INDEX (created_at) |

`tickets`
| Column | Type | Rules |
|---|---|---|
| id | INT UNSIGNED AUTO_INCREMENT | PK |
| booking_id | INT UNSIGNED | FK → bookings.id, ON DELETE RESTRICT, UNIQUE |
| ticket_number | VARCHAR(30) | required, UNIQUE |
| issued_by | INT UNSIGNED | FK → users.id, ON DELETE RESTRICT |
| issued_at | DATETIME | default CURRENT_TIMESTAMP |

**Relationships**: buses 1 : N schedules · routes 1 : N schedules · schedules 1 : N bookings · bookings 1 : 0..1 tickets · users 1 : N schedules (created_by), bookings (seller_id), tickets (issued_by).

**State transitions**: schedule `scheduled → cancelled` (Admin only, one way). Bookings have no states in this version (cancellation is deferred).

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Create schedule | fare | form input; prefilled from `routes.base_fare` |
| Create booking | fare_paid | `schedules.fare` read inside the booking transaction |
| Create booking | seller_id | the logged in user's id from the JWT (spec for feature 5) |
| Create booking | booking_code | derived after insert: `BK-` + departure date `YYYYMMDD` + `-` + id zero padded to 5 (e.g. `BK-20261205-00042`) |
| Issue ticket | ticket_number | derived: `TKT-` + issue date `YYYYMMDD` + `-` + booking id zero padded to 5 |
| Issue ticket | issued_by | the logged in user's id from the JWT |
| Seats left on a schedule | count | `buses.seat_count` minus `COUNT(bookings)` for that schedule |
| Today / this day (dashboards, reports) | the date boundary | Bangkok time: the session time zone `+07:00` set on each pool connection, and `CURDATE()` in SQL |
| Seed passwords | password_hash | bcrypt hashes (cost 10) of the test passwords below, generated once with `bcryptjs` and pasted into the SQL file |

**Key invariants**:
- One seat per schedule per booking: enforced by the unique key (database).
- seat_number between 1 and the bus seat_count: enforced in the booking API inside the transaction.
- No booking on a cancelled or past schedule: enforced in the booking API.
- History is never deleted by cascade: every FK is `ON DELETE RESTRICT`.
- Passwords exist only as bcrypt hashes.

**Security model**: The database has no per row security; the app enforces roles (spec for feature 5). Admin writes buses, routes, schedules, users. Sellers write bookings and tickets and read buses, routes, schedules. All SQL uses parameters. Customer phone and email are personal data; they are shown only to logged in staff.

**Seed data** (in the SQL file, for local demo and for the instructor in production):
- Admin: `admin@example.com` / `Admin@123`, name "System Admin".
- Ticket Seller: `seller@example.com` / `Seller@123`, name "Somchai Seller".
- A second seller `seller2@example.com` / `Seller@123` so the "seller sees only their own bookings" rule can be shown.
- Buses: 4, mixing Standard (40 seats), VIP (24 seats), and Sleeper (30 seats), with Thai style plates.
- Routes: Bangkok ⇄ Chiang Mai, Bangkok → Pattaya, Bangkok → Hua Hin, Bangkok → Khon Kaen, Bangkok → Phuket, with fares in baht.
- Schedules: 2 or more per route over the next 7 days, computed with `DATE_ADD(CURDATE(), INTERVAL n DAY)` so they are always upcoming on import day.
- 4 to 6 sample bookings with tickets across both sellers.

**Configuration required**: none new (uses spec 0001's `DB_*` variables).

**Critical test scenarios**:
- Happy path: import the file in phpMyAdmin, all six tables appear with seed rows, verifies **AC-1**, **AC-7**.
- Failure case: insert a duplicate seat for one schedule, get error 1062, verifies **AC-3**.
- Failure case: delete a bus that has schedules, get error 1451, verifies **AC-4**.
- Auth: seed users' `password_hash` begins with `$2a$` or `$2b$`, and login works with the test passwords, verifies **AC-6**.
- Time: `SELECT NOW()` through the app's pool returns Bangkok time on TiDB, verifies **AC-8**.

## Build plan

1. Write `database/bus_booking.sql`: `DROP DATABASE IF EXISTS` / `CREATE DATABASE`, `SET time_zone = '+07:00'`, the six tables in FK order with keys, indexes, and constraints, satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**.
2. Generate bcrypt hashes for the test passwords and add the seed inserts (users, buses, routes, schedules with relative dates, sample bookings and tickets), satisfies **AC-6**, **AC-7**.
3. Set `time_zone = '+07:00'` on every new pool connection in `src/lib/db.ts`, satisfies **AC-8**.
4. Add shared TypeScript row types for the six tables in `src/lib/types.ts`, satisfies **AC-1** (so later features read the same shape).
5. Import the file in XAMPP phpMyAdmin and check tables, duplicate seat, and FK delete errors; run it in TiDB when the cloud database exists (deployment feature), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**.

## Consequences

- **Easier**: one import sets up any machine; double booking is impossible at the database level; reports are stable against later fare changes.
- **Harder**: no customer history; booking cancellation will need a status column and a change to the seat unique key when it is built (deferred).
- **Watch**: TiDB enforces CHECK constraints only when `tidb_enable_check_constraint` is on, so every CHECK rule is also validated in the app. Importing the file again wipes all data (fine for this project, say so in the README).

## Follow-up

- Cloud deployment feature (16) runs the same file on TiDB and confirms **AC-2**.
- Booking cancellation (deferred) will need `bookings.status` and a different seat uniqueness rule.
