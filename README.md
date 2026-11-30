# BusGo Ticketing: Bus Ticket Booking System (DIT205)

A web app for a bus company with three roles. **Admins** manage users, buses, routes, and schedules and read booking and sales reports. **Ticket Sellers** search trips, book a walk in customer onto a seat, issue a printable ticket, and see their own sales. **Customers** create an account, book a seat online, and get their ticket instantly.

Built with Next.js 16 (React, TypeScript), Tailwind CSS, MySQL (`mysql2`, plain SQL), JWT authentication (`jose` + `bcryptjs`), and role based access control.

> **Setting up?** Follow [SETUP.md](SETUP.md): install, run locally with XAMPP, cloud database, and Vercel deploy, step by step.

## Test accounts

| Role                                               | Email                  | Password       |
| -------------------------------------------------- | ---------------------- | -------------- |
| Admin                                              | `admin@example.com`    | `Admin@123`    |
| Ticket Seller                                      | `seller@example.com`   | `Seller@123`   |
| Ticket Seller (second, to show "own records only") | `seller2@example.com`  | `Seller@123`   |
| Customer                                           | `customer@example.com` | `Customer@123` |

## Run it locally with XAMPP

You need **XAMPP** (MySQL + Apache) and **Node.js 20 or newer**.

1. **Start the database.** Open the XAMPP manager → _Manage Servers_ → start **MySQL Database** and **Apache Web Server** (both turn green).
2. **Create the database.** Open http://localhost/phpmyadmin → _Import_ → choose `database/bus_booking.sql` → _Go_.
   This creates the `bus_booking` database with all tables and sample data. Importing again resets everything.
   (No phpMyAdmin? `npm run db:import` does the same.)
3. **Configure the app.** Copy `.env.example` to `.env.local`. The XAMPP defaults already match (`root`, no password, port 3306). Put a long random value in `JWT_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
4. **Install and start.**
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:3000 and log in with a test account.

Check the database connection any time at http://localhost:3000/api/health.

## Scripts

| Command                       | What it does                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`                 | Development server on port 3000                                                                  |
| `npm run build` / `npm start` | Production build / run it                                                                        |
| `npm run lint`                | ESLint                                                                                           |
| `npm run typecheck`           | TypeScript check                                                                                 |
| `npm run format`              | Prettier                                                                                         |
| `npm run db:import`           | Create or reset the database from `database/bus_booking.sql` (add `-- --env .env.tidb` for TiDB) |
| `npm run db:check`            | Check tables, seed data, constraints, and Bangkok time                                           |

## Project layout

```
database/bus_booking.sql   schema + seed data (phpMyAdmin or TiDB)
src/proxy.ts               page guard: logged out → /login, role routing
src/lib/                   db pool, env check, JWT session, auth, validators, queries
src/app/api/               REST API (auth, buses, routes, schedules, bookings, tickets, users)
src/app/admin/             Admin pages
src/app/seller/            Ticket Seller pages
src/app/customer/          Customer pages (search, book, my trips); sign up in src/app/register/
src/components/            app shell, UI kit, seat grid, ticket card
docs/                      scope, specs, deployment guide, submission pack
```

## Security in short

- Passwords are bcrypt hashed; the plain password is never stored or returned.
- Login sets an 8 hour JWT in an httpOnly, SameSite=Lax cookie (Secure in production).
- `src/proxy.ts` redirects logged out visitors; every page layout and every API route rechecks the user and role in the database, so disabling a user or changing a role takes effect immediately.
- API answers `401` when not logged in and `403` when the role is not allowed. All SQL is parameterized.

## Deploying

**New machine? Start with [SETUP.md](SETUP.md).** Cloud details: [docs/deployment.md](docs/deployment.md) (TiDB Cloud + Vercel). Submission material: [docs/submission.md](docs/submission.md).
