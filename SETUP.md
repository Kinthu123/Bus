# Setup guide: BusGo Ticketing (DIT205 Bus Ticket Booking System)

Everything in the code is built and tested. This guide takes you from a fresh computer to a working local app (XAMPP) and a public URL (TiDB Cloud + Vercel). Follow it top to bottom; every step ends with a **Check** so you know it worked.

Total time: about 30 to 45 minutes.

| Part                                                     | What you get                 | Needed for             |
| -------------------------------------------------------- | ---------------------------- | ---------------------- |
| [1. Install tools](#1-install-tools)                     | Node.js, git, XAMPP          | everything             |
| [2. Get the code](#2-get-the-code)                       | the project on your machine  | everything             |
| [3. Run locally with XAMPP](#3-run-locally-with-xampp)   | app at http://localhost:3000 | the class presentation |
| [4. Cloud database (TiDB)](#4-cloud-database-tidb-cloud) | database online              | the public URL         |
| [5. Deploy on Vercel](#5-deploy-on-vercel)               | `https://….vercel.app`       | the submission         |
| [6. Finish the submission](#6-finish-the-submission)     | URL in the docs, video ready | the submission         |

**Test logins** (created by the database import):

| Role                   | Email                  | Password       |
| ---------------------- | ---------------------- | -------------- |
| Admin                  | `admin@example.com`    | `Admin@123`    |
| Ticket Seller          | `seller@example.com`   | `Seller@123`   |
| Ticket Seller (second) | `seller2@example.com`  | `Seller@123`   |
| Customer               | `customer@example.com` | `Customer@123` |

---

## 1. Install tools

1. **Node.js 20 or newer**: https://nodejs.org (the LTS version).
2. **git**: https://git-scm.com (macOS usually has it; Windows: install "Git for Windows").
3. **XAMPP**: https://www.apachefriends.org.

**Check:** in a terminal (Windows: PowerShell) run:

```bash
node -v
git --version
```

Node should print `v20` or higher.

## 2. Get the code

```bash
git clone https://github.com/Kinthu123/Bus.git
cd Bus
npm install
```

The repository is private, so git may ask you to sign in to GitHub (as `Kinthu123`, or an account you added as a collaborator).

**Check:** `npm install` finishes with no `ERR!` lines.

## 3. Run locally with XAMPP

1. Open the XAMPP Control Panel (macOS: XAMPP → _manager-osx_ → _Manage Servers_) and **start MySQL** and **Apache**. Both turn green.
2. Create your local settings file:
   - macOS / Linux: `cp .env.example .env.local`
   - Windows (PowerShell): `copy .env.example .env.local`
3. Open `.env.local` and replace `JWT_SECRET` with a long random string. Make one with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Leave the other values as they are; they match a default XAMPP (`127.0.0.1`, port `3306`, user `root`, no password).
4. Create the database, either way:
   - **phpMyAdmin** (nice to show in class): open http://localhost/phpmyadmin → _Import_ → choose `database/bus_booking.sql` → _Go_.
   - **One command:** `npm run db:import`
5. **Check:**
   ```bash
   npm run db:check
   ```
   It ends with **All database checks passed.**
6. Start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 and log in with a test account above.

> Importing again resets all data. That's handy before a demo.

## 4. Cloud database (TiDB Cloud)

1. Sign up at https://tidbcloud.com and create a free **Starter / Serverless** cluster (pick a nearby region, for example Singapore).
2. Open the cluster → **Connect** → _Connect With: General_. Note the **Host**, **Port** (`4000`) and **User** (looks like `xxxxxxxx.root`), and click **Generate Password** (it is shown only once; keep it safe).
3. Create your TiDB settings file (git ignores it, so your password is never uploaded):
   - macOS / Linux: `cp .env.tidb.example .env.tidb`
   - Windows: `copy .env.tidb.example .env.tidb`
4. Open `.env.tidb`, fill in `DB_HOST`, `DB_USERNAME` and `DB_PASSWORD`, and **save the file**.
5. Import the database into TiDB:
   ```bash
   npm run db:import -- --env .env.tidb
   ```
6. **Check:** the output shows `TLS …` on the _Connected_ line and ends with **All database checks passed.**

Alternative without the script: paste the whole of `database/bus_booking.sql` into TiDB's **SQL Editor** and run it, then run `npm run db:check -- --env .env.tidb`.

## 5. Deploy on Vercel

1. Sign in at https://vercel.com **with GitHub** (the account that owns `Kinthu123/Bus`) → **Add New… → Project** → import **Bus**.
2. Before clicking Deploy, open **Environment Variables** and add these seven:

   | Name          | Value                                                         |
   | ------------- | ------------------------------------------------------------- |
   | `DB_HOST`     | from your `.env.tidb`                                         |
   | `DB_PORT`     | `4000`                                                        |
   | `DB_USERNAME` | from your `.env.tidb`                                         |
   | `DB_PASSWORD` | from your `.env.tidb`                                         |
   | `DB_DATABASE` | `bus_booking`                                                 |
   | `DB_SSL`      | `true`                                                        |
   | `JWT_SECRET`  | a **new** random string (run the command from step 3.3 again) |

3. Click **Deploy** and wait for the success screen.
4. **Check:** open `https://<your-project>.vercel.app/api/health`. It should show `"database":"connected"`.
5. Log in on the public URL as Admin, Seller and Customer and click through once.

If health says `unreachable`, recheck the variables (port `4000`, `DB_SSL=true`, no spaces), then **Deployments → ⋯ → Redeploy**. Changes to variables only apply after a redeploy.

## 6. Finish the submission

1. Put your Vercel URL into **Requirement 1** of [docs/submission.md](docs/submission.md) and tick the _Deployment_ items in its checklist.
2. Print check: open any ticket in the app and press **Ctrl+P** (Windows) or **⌘P** (Mac). The preview should show only the boarding pass, on one page.
3. Save and upload the change:
   ```bash
   git add docs/submission.md
   git commit -m "docs: add deployment URL"
   git push
   ```
4. Record the video following the storyboard in [docs/submission.md](docs/submission.md) (Admin, Seller, Customer, connected workflow, security, about 10 minutes).

## Before you record or present

- Run `npm run db:import` (local) and `npm run db:import -- --env .env.tidb` (cloud) again **on the same day**. The sample trips are dated from the import day, so they need to be fresh to show as upcoming.
- On the presentation machine: start XAMPP (MySQL + Apache), `npm run dev`, open http://localhost:3000.
- Backup plan: the Vercel URL works in any browser.

## Troubleshooting

| You see                                             | Fix                                                         |
| --------------------------------------------------- | ----------------------------------------------------------- |
| `ECONNREFUSED`                                      | MySQL isn't running: start it in XAMPP                      |
| `ER_ACCESS_DENIED_ERROR`                            | wrong `DB_USERNAME` or `DB_PASSWORD`                        |
| `ENOTFOUND`                                         | wrong `DB_HOST`                                             |
| `Unknown database 'bus_booking'`                    | run `npm run db:import`                                     |
| `Missing environment variables` when the app starts | `.env.local` is missing or incomplete (step 3.2)            |
| `Missing in .env.tidb: DB_HOST, …`                  | the file wasn't saved, or the values are empty              |
| Login works but there are no trips to book          | the sample dates have passed: run `npm run db:import` again |
| Port 3000 already in use                            | stop the other app, or run `npm run dev -- -p 3001`         |
| phpMyAdmin won't open                               | start **Apache** in XAMPP too                               |

## Useful commands

| Command                              | What it does                                                     |
| ------------------------------------ | ---------------------------------------------------------------- |
| `npm run dev`                        | start the app at http://localhost:3000                           |
| `npm run db:import`                  | create or reset the database (add `-- --env .env.tidb` for TiDB) |
| `npm run db:check`                   | check the database tables, sample data, rules and time zone      |
| `npm run build`                      | production build (what Vercel runs)                              |
| `npm run lint` / `npm run typecheck` | code checks                                                      |

More detail: [README.md](README.md) (project overview), [docs/deployment.md](docs/deployment.md) (cloud notes), [docs/submission.md](docs/submission.md) (credentials and storyboard).
