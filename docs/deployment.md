# Deployment guide: TiDB Cloud + Vercel

This puts the app on a public URL for the instructor. The code does not change: only the environment variables point at the cloud database. Your local XAMPP setup keeps working for the presentation.

| Part | Service | Free tier |
|---|---|---|
| Database | TiDB Cloud (Starter / Serverless) | yes |
| App (frontend + API) | Vercel | yes (Hobby) |
| Source code | GitHub | yes |

## 1. Create the TiDB Cloud database

1. Sign up at https://tidbcloud.com and create a **Starter (Serverless)** cluster. Pick the region closest to you (for example Singapore).
2. When the cluster is ready, click **Connect**. Choose *Connect with: General* and note:
   - **Host** (looks like `gateway01.<region>.prod.aws.tidbcloud.com`)
   - **Port** `4000`
   - **User** (looks like `xxxxxxxx.root`)
   - **Password** (click *Generate password* and copy it somewhere safe; it is shown once)
3. Load the schema and seed data, using either option:
   - **SQL Editor (easiest):** open the cluster's **SQL Editor**, paste the whole contents of `database/bus_booking.sql`, and run all statements. It creates the `bus_booking` database.
   - **npm script (no MySQL client needed):** copy `.env.tidb.example` to `.env.tidb`, fill in the host, user, and password, then run `npm run db:import -- --env .env.tidb`.
   - **MySQL command line:** from the project folder run (macOS paths shown):
     ```bash
     mysql --comments -h <HOST> -P 4000 -u '<USER>' -p --ssl-mode=VERIFY_IDENTITY --ssl-ca=/etc/ssl/cert.pem < database/bus_booking.sql
     ```
4. Check it worked: in the SQL Editor run `SELECT email, role FROM bus_booking.users;`. You should see the three test accounts.

> Note: the seed schedules are dated relative to the day you import, so trips are always "upcoming" right after import. Import again before you present or submit if the dates have passed.

## 2. Put the code on GitHub

`.env.local` is ignored by git, so your secrets stay on your machine. Create an empty repository on GitHub (private is fine; Vercel can read private repos), then from the project folder:

```bash
git add .
git commit -m "feat: bus ticket booking system"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## 3. Deploy on Vercel

1. Sign in at https://vercel.com with GitHub → **Add New… → Project** → import your repository.
2. Framework preset: **Next.js** (detected automatically). Leave the build settings as they are.
3. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `DB_HOST` | your TiDB host |
   | `DB_PORT` | `4000` |
   | `DB_USERNAME` | your TiDB user (`xxxxxxxx.root`) |
   | `DB_PASSWORD` | your TiDB password |
   | `DB_DATABASE` | `bus_booking` |
   | `DB_SSL` | `true` |
   | `JWT_SECRET` | a new long random string (do not reuse the local one) |

4. Click **Deploy**. When it finishes you get a URL like `https://<project>.vercel.app`.

## 4. Test the public URL

1. Open `https://<project>.vercel.app/api/health`. It should say `"database":"connected"`.
2. Log in as Admin and as Seller and walk the storyboard in [submission.md](submission.md).
3. If health says `unreachable`: check the env vars (especially `DB_SSL=true` and port `4000`), then **Redeploy** from the Vercel dashboard (env var changes need a redeploy).

## Switching between local and cloud

Only `.env.local` decides which database the local app uses:

```
# XAMPP                     # TiDB Cloud
DB_HOST=127.0.0.1           DB_HOST=gateway01....tidbcloud.com
DB_PORT=3306                DB_PORT=4000
DB_USERNAME=root            DB_USERNAME=xxxxxxxx.root
DB_PASSWORD=                DB_PASSWORD=<tidb password>
DB_SSL=false                DB_SSL=true
```

## Presentation machine checklist

- XAMPP installed; start MySQL and Apache; import `database/bus_booking.sql` in phpMyAdmin.
- Node.js 20+ installed.
- Copy the project folder **with** `node_modules` (or run `npm install` beforehand; lab Wi Fi can be slow) and a `.env.local` pointing at XAMPP.
- `npm run dev`, open http://localhost:3000.
- Backup plan: the Vercel URL works from any browser.
