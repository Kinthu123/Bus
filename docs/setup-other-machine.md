# Finish setup on another machine

Everything in the code is built and verified. These are the steps that need your accounts or your machine. Follow them top to bottom; each one says how to check it worked.

Total time: about 30 minutes.

## 0. Get the code

Install **Node.js 20+** (https://nodejs.org) and **git**, then:

```bash
git clone https://github.com/Kinthu123/Bus.git
cd Bus
npm install
```

## 1. Local database with XAMPP (for the presentation)

1. Install XAMPP (https://www.apachefriends.org). Open the XAMPP Control Panel / manager and **start MySQL** and **Apache**.
2. Create your local settings file:
   - macOS / Linux: `cp .env.example .env.local`
   - Windows (PowerShell): `copy .env.example .env.local`
3. Open `.env.local` and replace `JWT_SECRET` with a long random string. Generate one with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   The other values already match a default XAMPP (`127.0.0.1`, port `3306`, user `root`, no password).
4. Create the database, either way:
   - **phpMyAdmin** (nice to show in class): http://localhost/phpmyadmin → *Import* → `database/bus_booking.sql` → *Go*
   - **or** one command: `npm run db:import`
5. **Check:** `npm run db:check` ends with *All database checks passed.*
6. Start the app: `npm run dev`, open http://localhost:3000, log in as `admin@example.com` / `Admin@123` (also `seller@example.com` / `Seller@123` and `customer@example.com` / `Customer@123`).

## 2. Cloud database with TiDB Cloud

1. In TiDB Cloud open your cluster → **Connect** → *Connect With: General*. Click **Generate Password** if you have not yet (it is shown once).
2. Create your TiDB settings file (git ignores it):
   - macOS / Linux: `cp .env.tidb.example .env.tidb`
   - Windows: `copy .env.tidb.example .env.tidb`
3. Fill in `DB_HOST`, `DB_USERNAME` (looks like `xxxxxxxx.root`) and `DB_PASSWORD` in `.env.tidb`, and **save**.
4. Import the schema and sample data into TiDB:
   ```bash
   npm run db:import -- --env .env.tidb
   ```
5. **Check:** the output shows `TLS …` on the *Connected* line and ends with *All database checks passed.*
   (Alternative without the script: paste `database/bus_booking.sql` into TiDB's **SQL Editor** and run it, then run `npm run db:check -- --env .env.tidb`.)

## 3. Deploy on Vercel

1. Sign in at https://vercel.com with the GitHub account that owns `Kinthu123/Bus` → **Add New… → Project** → import **Bus**.
2. Before clicking Deploy, open **Environment Variables** and add these 7 (copy the first five from your `.env.tidb`):

   | Name | Value |
   |---|---|
   | `DB_HOST` | from `.env.tidb` |
   | `DB_PORT` | `4000` |
   | `DB_USERNAME` | from `.env.tidb` |
   | `DB_PASSWORD` | from `.env.tidb` |
   | `DB_DATABASE` | `bus_booking` |
   | `DB_SSL` | `true` |
   | `JWT_SECRET` | a **new** random string (run the command from step 1.3 again) |

3. Click **Deploy** and wait for *Congratulations*.
4. **Check:** open `https://<your-project>.vercel.app/api/health` → `{"status":"ok","database":"connected",...}`.
   If it says `unreachable`: recheck the variables (port `4000`, `DB_SSL=true`), then **Deployments → ⋯ → Redeploy** (env changes need a redeploy).
5. Log in on the public URL as Admin, Seller, and Customer and click through once.

## 4. Fill in the submission

1. Put your Vercel URL into **Requirement 1** of `docs/submission.md`.
2. Tick the *Deployment* items in its checklist.
3. Open a ticket in the app and press **Ctrl+P / ⌘P**: the print preview should show only the boarding pass on one page (the last open design check).
4. Commit and push:
   ```bash
   git add docs/submission.md
   git commit -m "docs: add deployment URL"
   git push
   ```

## 5. Before you record or present

- Run `npm run db:import` (local) and/or `npm run db:import -- --env .env.tidb` (cloud) again the same day. The sample trips are dated from the import day, so they must be fresh to show as upcoming.
- Follow the storyboard in `docs/submission.md` (6 scenes, about 8 minutes).
- Backup plan: if the lab machine has problems, the Vercel URL works in any browser.

## If something goes wrong

| Message | Fix |
|---|---|
| `ECONNREFUSED` | MySQL is not running: start it in XAMPP |
| `ER_ACCESS_DENIED_ERROR` | wrong `DB_USERNAME` / `DB_PASSWORD` |
| `ENOTFOUND` | wrong `DB_HOST` |
| `Unknown database 'bus_booking'` | run `npm run db:import` |
| `Missing environment variables` when starting the app | `.env.local` is missing or incomplete |
| Login works but no trips to book | seed dates passed: run `npm run db:import` again |
