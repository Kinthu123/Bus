# DIT205 Final Project: Bus Ticket Booking System (BusGo Ticketing)

## 1. Project overview

A web based Bus Ticket Booking System for managing buses, routes, schedules, customer bookings, and ticket sales. Two roles with different dashboards and permissions:

- **Admin**: manages user accounts and roles, buses, routes, and schedules; reads booking and sales reports.
- **Ticket Seller**: searches schedules, books walk in customers onto a seat, issues tickets, and reads their own booking and sales records.

**Technologies:** Next.js 16 and React 19 (TypeScript), Tailwind CSS, MySQL (XAMPP MariaDB locally, TiDB Cloud in production), `mysql2` with parameterized SQL, JWT (`jose`) in an httpOnly cookie, bcrypt password hashing, Role Based Access Control, Vercel hosting, GitHub.

## 2. Submission requirements

### Requirement 1: Project URL

`https://<your-project>.vercel.app` ← replace after deploying (see [deployment.md](deployment.md))

### Requirement 2: Login credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@123` |
| Ticket Seller | `seller@example.com` | `Seller@123` |
| Ticket Seller (second account) | `seller2@example.com` | `Seller@123` |

The Admin account has full management permissions. Ticket Seller accounts have restricted sales permissions.

### Requirement 3: Demonstration video

Follow the storyboard below (about 7 to 9 minutes).

## 3. Demonstration storyboard

**Before recording:** import `database/bus_booking.sql` again (fresh seed, upcoming dates), start the app, open two browser windows (one normal, one private) so Admin and Seller can be logged in side by side for Scene 4.

### Scene 1: Introduction (30 s)

Show the login page (brand panel) and say:

> "This is my DIT205 Bus Ticket Booking System, called BusGo Ticketing. It is a web application developed with Next.js, React, and MySQL. It has two user roles, Admin and Ticket Seller, protected by JWT authentication and role based access control. The application is deployed on Vercel and the database is hosted on TiDB Cloud."

### Scene 2: Admin workflow (2 to 3 min)

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the public URL | Login page appears |
| 2 | Log in as `admin@example.com` | Admin dashboard opens |
| 3 | Point at the stat cards | Revenue, tickets waiting, upcoming trips, buses/routes, users |
| 4 | Sidebar → **Users** | Registered users with roles and status |
| 5 | **Add user**: "Narin Seller", `narin@example.com`, role Ticket Seller, password `Seller@123` → Create | New seller appears; show **Edit** to change the role and the **Disable** action |
| 6 | Sidebar → **Buses** | Bus records |
| 7 | **Add bus**: "Express 05", plate `10-3456 BKK`, Standard, 40 seats | New bus saved |
| 8 | **Edit** the new bus (rename to "Express 05 Plus") | Updated information appears |
| 9 | Sidebar → **Routes**; add Bangkok → Ayutthaya, 80 km, ฿120 | Route saved |
| 10 | Sidebar → **Schedules**; add a trip: route Bangkok → Ayutthaya (fare fills in automatically), bus Express 05 Plus, departure tomorrow 10:00 | Trip appears as Scheduled |
| 11 | Sidebar → **Reports** | All bookings, revenue, sales by seller and by payment; filter by date or seller |
| 12 | **Log out** | Login page appears |

Say: *"The Admin can manage system information and user permissions."*

### Scene 3: Ticket Seller workflow (2 to 3 min)

| Step | Action | Expected result |
|---|---|---|
| 1 | Log in as `seller@example.com` | Seller dashboard opens (today's sales, tickets to issue) |
| 2 | Sidebar → **Buses** | Bus information appears (view only, no edit buttons) |
| 3 | **Search trips**: From Bangkok, To Chiang Mai, a date | Matching schedules with fare and seats left |
| 4 | **Select** a trip | Schedule details and the seat map (taken seats greyed out) |
| 5 | Pick a seat; enter customer name, phone, payment method | Booking form completed; total to collect shown |
| 6 | **Confirm booking** | "Booking confirmed" with a booking code (saved in MySQL) |
| 7 | **Issue ticket** | Boarding pass ticket with ticket number; show **Print ticket** |
| 8 | Sidebar → **Bookings** | New booking at the top, marked Issued |
| 9 | Sidebar → **Sales** | Seller's own totals: today, month, by day, by payment |
| 10 | **Log out** | Login page appears |

Optional: open phpMyAdmin and show the new row in the `bookings` and `tickets` tables.

### Scene 4: Connected workflow (1 min)

| Step | Role | Action |
|---|---|---|
| 1 | Admin | Creates a new bus (or uses Express 05 Plus from Scene 2) |
| 2 | Admin | Adds the Bangkok → Ayutthaya route and a schedule for tomorrow |
| 3 | Ticket Seller | Logs in |
| 4 | Ticket Seller | Searches Bangkok → Ayutthaya: the new trip appears |
| 5 | Ticket Seller | Books seat 1 for a customer |
| 6 | Ticket Seller | Issues the ticket |
| 7 | Admin | Refreshes **Reports** (or the dashboard): the new booking appears; open it to see the same ticket |

Say: *"Information created by the Admin is immediately available to the Ticket Seller, and bookings made by the Seller are visible to the Admin, because both roles share the same database."*

### Scene 5: Security and authorization (1 min)

| Test | How to show it | Expected result |
|---|---|---|
| Admin opens User Management | Admin → Users | Allowed |
| Seller opens User Management | Logged in as Seller, type `/admin/users` in the address bar | **Access denied** page (HTTP 403) |
| Admin creates a bus | Admin → Buses → Add bus | Allowed |
| Seller tries to delete a bus | As Seller, open the browser console and run `fetch('/api/buses/1',{method:'DELETE'}).then(r=>r.json()).then(console.log)` | `{ error: "Access denied" }` (403) |
| Seller creates a booking | Scene 3 | Allowed |
| Seller cannot see another seller's booking | As seller2, open `/seller/bookings/1` | Not found |
| Logged out user opens a protected page | Log out, then type `/admin` or `/seller` | Redirected to the login page |
| Disabled user is cut off | Admin disables a seller while that seller is logged in; the seller clicks any page | Sent back to login; logging in shows "Your account is disabled" |

Mention: passwords are stored as bcrypt hashes (show the `password_hash` column in phpMyAdmin), the session is a signed JWT in an httpOnly cookie that expires after 8 hours, and every API route checks the role on the server.

### Scene 6: Conclusion (30 s)

> "In conclusion, my Bus Ticket Booking System provides bus management, route and schedule management, customer booking with seat selection, and ticket issuing. It implements JWT authentication and role based access control to separate Admin and Ticket Seller permissions. The application is deployed online on Vercel and its database is hosted on TiDB Cloud. Thank you."

## 4. Connected workflow diagram

```
 Admin                                   Shared MySQL database                    Ticket Seller
 ─────                                   ─────────────────────                    ─────────────
 Users  ───────────────────────────────▶ users
 Buses  ───────────────────────────────▶ buses ──┐
 Routes ───────────────────────────────▶ routes ─┼─▶ schedules ◀──────────────── Search trips
 Schedules ────────────────────────────▶         ┘       │
                                                         ▼
                                                     bookings ◀───────────────── Book seat
                                                         │
                                                         ▼
                                                     tickets  ◀───────────────── Issue ticket
 Reports / dashboard ◀──────────────────── bookings + tickets ──────────────────▶ My bookings / My sales
```

## 5. Final submission checklist

### Deployment
- [ ] Application deployed on Vercel
- [ ] Database deployed on TiDB Cloud (`database/bus_booking.sql` imported)
- [ ] Public URL accessible
- [ ] `/api/health` shows `connected`
- [ ] Production environment variables configured (`DB_*`, `DB_SSL=true`, new `JWT_SECRET`)
- [ ] Application works without localhost dependencies

### Admin testing
- [x] Admin login works
- [x] Dashboard works
- [x] User management works (create, edit role, disable)
- [x] Bus CRUD works
- [x] Route management works
- [x] Schedule management works (create, edit, cancel)
- [x] Reports work (filters by date and seller)
- [x] Admin logout works

### Ticket Seller testing
- [x] Seller login works
- [x] Bus view works (read only)
- [x] Schedule search works
- [x] Customer booking works (seat map, double booking blocked)
- [x] Ticket issuing works (once per booking, printable)
- [x] Booking records work (own only)
- [x] Seller logout works

### Security testing
- [x] Passwords are hashed (bcrypt)
- [x] JWT authentication works (8 hour httpOnly cookie)
- [x] Protected pages require login
- [x] Admin and Seller permissions are enforced (pages and APIs)
- [x] Unauthorized API requests are rejected (401 / 403)

The ticked items were tested locally on MariaDB 10.4 (the same version as XAMPP). Tick the deployment items after the Vercel deploy.

### Submission
- [ ] Public project URL filled in above
- [x] Admin credentials prepared
- [x] Ticket Seller credentials prepared
- [x] Demonstration storyboard prepared
- [ ] Demonstration video recorded
- [ ] Final project presentation prepared
