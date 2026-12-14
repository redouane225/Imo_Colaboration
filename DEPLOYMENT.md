# Deploying IMO dz online

This guide covers deploying the app as a real private web app:

- **Next.js 16** application hosted on **Vercel**
- **PostgreSQL** database hosted on **Supabase**
- **Prisma** for the data layer
- Custom JWT cookie authentication (no external auth provider)

The same application can run on Railway, Render, Fly.io or a VPS; the last section covers the differences.

---

## 0. Before you start

You need:

- A [GitHub](https://github.com) account (Vercel deploys from a repository)
- A [Vercel](https://vercel.com) account (free Hobby plan is enough)
- A [Supabase](https://supabase.com) account (free plan is enough for a small group)
- Node.js 20 or 22 installed locally
- This project working locally (`npm run setup`, `npm run bootstrap`, `npm run dev`)

> The schema is already PostgreSQL. For development, use a separate Supabase project (or the optional SQLite demo) so production data stays isolated.

---

## 1. Create the Supabase project

1. Sign in at <https://supabase.com/dashboard>.
2. Click **New project**.
3. Choose an organization, a project name (for example `imo-dz`), and a strong **database password**. Store that password in a password manager.
4. Choose a region close to Algeria/Europe. Good choices:
   - `eu-central-1` (Frankfurt)
   - `eu-west-3` (Paris)
   - `eu-south-1` (Milan)
5. Click **Create new project** and wait for provisioning.
6. Open **Project Settings → Database** (or the **Connect** button) and copy the PostgreSQL connection strings.

Supabase exposes three useful connection modes:

| Mode | Port | Use it for |
| --- | --- | --- |
| Transaction pooler | `6543` | `DATABASE_URL` used by the deployed app |
| Session pooler | `5432` | `DIRECT_URL` for schema changes/migrations |
| Direct connection | `5432` | alternative direct URL (may be IPv6-only) |

For Prisma + serverless, use:

```env
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require"
DIRECT_URL="postgresql://postgres.<project-ref>:<password>@<region>.pooler.supabase.com:5432/postgres?sslmode=require"
```

Notes:

- Replace `<project-ref>`, `<password>` and `<region>` with your values.
- If your password contains special characters (`@`, `#`, `%`, `/`, `:`), URL-encode it first:
  ```bash
  node -e "console.log(encodeURIComponent(process.argv[1]))" "your-password"
  ```
- `pgbouncer=true` and `connection_limit=1` are required for Prisma with the transaction pooler.
- `sslmode=require` is required by Supabase.
- Newer Supabase projects expose the direct host `db.<project-ref>.supabase.co` as **IPv6-only**. If that host does not resolve on your network, use the **session pooler** (`...pooler.supabase.com:5432`) for `DIRECT_URL`, as shown above.

---

## 2. Configure Prisma for PostgreSQL

The schema in this repository is **already configured for PostgreSQL**:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

If you previously switched it to SQLite for an offline demo, change the provider back to `postgresql` and restore the `directUrl` line.

Put the Supabase URLs into `.env`:

```env
DATABASE_URL="postgresql://...:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require"
DIRECT_URL="postgresql://...:5432/postgres?sslmode=require"
AUTH_SECRET="a-long-random-production-secret"
```

Generate the client and create the tables:

```bash
npx prisma generate
npx prisma db push
```

`db push` is the simplest option for this single-group MVP.

For a longer-lived project, use migrations instead:

```bash
npx prisma migrate dev --name init
```

Prisma needs a shadow database for `migrate dev`. If Supabase refuses to create one, either:

- use `npx prisma db push` for now, or
- create a second empty Supabase project and set `shadowDatabaseUrl` in the datasource.

Commit the `prisma/migrations` folder if you use migrations.

### Test the connection locally

```bash
npm run test:db   # pooled + direct URLs must both report OK
npm run build
npm start
```

Then open <http://localhost:3000>, sign in, and verify the app reads/writes to Supabase. At this point the local app is using the production database; switch `.env` back to SQLite only if you prefer an offline demo (and change the schema provider back to `sqlite`).

---

## 3. Create the production professor account

Do **not** run `npm run db:seed` on a real production database: the demo seed deletes all data and creates demo accounts with known passwords.

Use the safe bootstrap script instead. It creates or updates the professor and the single group without deleting anything. The script also reads `PROFESSOR_EMAIL`, `PROFESSOR_PASSWORD`, `PROFESSOR_NAME` and `GROUP_NAME` from `.env` automatically:

```bash
# Bash / macOS / Linux
PROFESSOR_EMAIL="professor@your-domain.dz" \
PROFESSOR_PASSWORD="a-long-unique-password" \
PROFESSOR_NAME="Pr. Amine Belkacem" \
GROUP_NAME="IMO dz" \
npm run bootstrap
```

```powershell
# Windows PowerShell
$env:PROFESSOR_EMAIL="professor@your-domain.dz"
$env:PROFESSOR_PASSWORD="a-long-unique-password"
$env:PROFESSOR_NAME="Pr. Amine Belkacem"
$env:GROUP_NAME="IMO dz"
npm run bootstrap
```

Then:

1. Sign in as the professor.
2. Open **Members**.
3. Invite each student by email.
4. Copy each invite link and send it privately (WhatsApp, email, etc.). The app does not send emails yet.

Students open the invite link, choose a name and password, and join the group.

> If you only want to demo the app online, you may run `npm run db:seed` once on a throwaway Supabase database. Never run it again after real data exists.

---

## 4. Generate a strong `AUTH_SECRET`

This secret signs the session cookies. Use a different value from the local one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copy the output. Treat it like a password. Changing it signs everyone out.

---

## 5. Push the project to GitHub

If the folder is not a Git repository yet:

```bash
git init
git add .
git commit -m "IMO dz MVP with light/dark theme"
git branch -M main
git remote add origin https://github.com/<your-username>/imo-dz.git
git push -u origin main
```

`.env` and `prisma/dev.db` are already ignored by `.gitignore`. Verify with:

```bash
git status
```

You should not see `.env` or `dev.db`.

---

## 6. Deploy on Vercel

1. Go to <https://vercel.com/new>.
2. Import the GitHub repository.
3. Framework preset: **Next.js** (detected automatically).
4. Root directory: the repository root.
5. Build command: `npm run build` (the default).
6. Install command: `npm install` (the default).
7. Add the environment variables:

| Name | Value | Environments |
| --- | --- | --- |
| `DATABASE_URL` | Supabase transaction pooler URL | Production, Preview, Development |
| `DIRECT_URL` | Supabase session/direct URL | Production, Preview, Development |
| `AUTH_SECRET` | the generated secret | Production, Preview, Development |
| `APP_URL` | `https://your-app.vercel.app` (used for invite links) | Production |
| `NODE_ENV` | `production` | Production (Vercel usually sets it automatically) |

Do **not** set `SHOW_DEMO_ACCOUNTS=true` on the production deployment.

Invitation links use `APP_URL` when set, otherwise Vercel's stable production domain (`VERCEL_PROJECT_PRODUCTION_URL`), and only fall back to the request host locally. They never use a per-deployment preview URL, so set `APP_URL` if you use a custom domain.

`prisma generate` runs automatically through the `postinstall` script.

8. Click **Deploy**.
9. Open the generated `https://<project>.vercel.app` URL.

### If the first page shows a database error

The tables may not exist yet. From your machine, with the production URLs in `.env`:

```bash
npx prisma db push
npm run bootstrap
```

Then reload the site.

Vercel environment variables can also be pulled locally:

```bash
npx vercel link
npx vercel env pull .env.production.local
```

Use those values when running Prisma commands, or run the commands from a shell where the variables are exported.

---

## 7. Add a custom domain (optional)

1. In Vercel, open the project → **Settings → Domains**.
2. Add your domain, for example `imo-dz.com` or `app.imo-dz.com`.
3. Create the DNS records Vercel shows (usually an `A` record for the apex and a `CNAME` for `www`).
4. Wait for DNS propagation. Vercel issues the HTTPS certificate automatically.
5. Update `APP_URL` to the new domain and redeploy so invitation links point at it. You do **not** need to change `AUTH_SECRET`; cookies are host-only and `secure` in production.

---

## 8. Post-deployment checklist

- [ ] Professor can sign in.
- [ ] The three students can accept their invites.
- [ ] A student can create a task under a category.
- [ ] The professor can approve/request changes.
- [ ] Meeting confirmation stays blocked until all 3 students are available.
- [ ] A student who is unavailable must leave a comment.
- [ ] Language switching (FR/EN) and light/dark theme work.
- [ ] Invite links are not publicly shared.
- [ ] `AUTH_SECRET` is long, random and unique to production.
- [ ] `APP_URL` matches the deployed domain (invite links use it).
- [ ] Security headers are present (CSP, `X-Frame-Options: DENY`, HSTS).
- [ ] Account lockout works after 5 failed logins.
- [ ] The professor can change their password from Settings.
- [ ] Backups are enabled (see below).

You can also point the test scripts at the deployed URL by editing `base` in `scripts/smoke.mjs` / `scripts/e2e.mjs`, or by setting it through an environment variable if you refactor them.

---

## 9. Supabase security notes

- Prisma connects with the PostgreSQL owner role. **Supabase Row Level Security does not protect this connection** because it is not using the Supabase anon/authenticated API. Authorization is enforced by the application (roles, group membership, server actions).
- Never expose `DATABASE_URL`, `DIRECT_URL` or `AUTH_SECRET` to the browser. They are server-only environment variables.
- Do not commit `.env` files.
- Keep the Supabase database password private.
- If you later add `supabase-js` in the browser, enable RLS on every table and write explicit policies.
- Rotate the database password and `AUTH_SECRET` if either leaks. Rotating `AUTH_SECRET` logs everyone out.
- After rotating the database password, update **both** `DATABASE_URL` (port 6543) and `DIRECT_URL` (port 5432). If only one is updated, `prisma db push` can succeed while the running app fails with "database credentials are not valid".

---

## 10. Backups and maintenance

**Supabase**

- Free plan: use `pg_dump` regularly:
  ```bash
  pg_dump "postgresql://...:5432/postgres?sslmode=require" > backup.sql
  ```
- Paid plans: enable daily backups in the Supabase dashboard.
- Before schema changes, take a manual backup.

**Prisma**

- When the schema changes:
  ```bash
  npx prisma db push
  npx prisma generate
  ```
  or, with migrations:
  ```bash
  npx prisma migrate deploy
  ```
- Redeploy on Vercel after changing `prisma/schema.prisma`.

**Monitoring**

- Vercel → **Logs** for runtime errors.
- Supabase → **Reports** for database connections, CPU and storage.
- Watch the connection count if you add many serverless instances; keep `connection_limit=1` with the transaction pooler.

---

## 11. Optional next steps

These are not required for the current MVP:

- **Real file uploads**: use Supabase Storage, create a private bucket, upload from a server action, and store the object path instead of an evidence URL.
- **Email notifications**: integrate Resend or Supabase Edge Functions to send invite links and meeting reminders.
- **Self-service password reset by email**: add a reset-token table and an email provider. Until then, the professor is reset manually with `npm run reset:password`, and members change their own password from **Settings**.
- **Global rate limiting**: login lockout (5 failures → 15 minutes) is built in. Add Upstash Redis or Vercel WAF rules if you also need to throttle across IPs.
- **Audit exports**: expose the activity log as CSV.
- **Multiple groups**: the current schema and UI assume one group; this would require a group selector and stricter authorization.

---

## 12. Deploying somewhere else

### Railway or Render

1. Create a PostgreSQL database on the platform (or use Supabase/Neon).
2. Create a web service from the GitHub repository.
3. Build command: `npm run build`.
4. Start command: `npm start`.
5. Add `DATABASE_URL`, `DIRECT_URL` (if applicable) and `AUTH_SECRET`.
6. Run `npx prisma db push` and `npm run bootstrap` once against the production database.

### VPS with Docker

1. Install Docker and a PostgreSQL container (or use a managed database).
2. Build the app image.
3. Run it with the production environment variables behind Nginx/Caddy with HTTPS.
4. Run schema sync and bootstrap from a one-off container.

### Neon instead of Supabase

Neon works the same way: copy the pooled connection string into `DATABASE_URL`, the direct string into `DIRECT_URL`, switch Prisma to `postgresql`, then `db push` and `bootstrap`.

---

## 13. Environment variable reference

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Runtime database connection (pooled in production) |
| `DIRECT_URL` | Production | Direct/session connection for schema operations |
| `AUTH_SECRET` | Yes | Signs the JWT session cookie (must be 32+ chars in production) |
| `APP_URL` | Production | Public URL used to build invitation links |
| `SHOW_DEMO_ACCOUNTS` | Optional | Set `true` only on a demo deployment; omit in production |
| `PROFESSOR_EMAIL` | Bootstrap only | First professor email |
| `PROFESSOR_PASSWORD` | Bootstrap only | First professor password (8+ characters) |
| `PROFESSOR_NAME` | Optional | Display name |
| `GROUP_NAME` | Optional | Group name (default `IMO dz`) |
| `RESET_EMAIL` / `RESET_PASSWORD` | Reset only | Used by `npm run reset:password` |

Local demo values are documented in `README.md`. Production values must never be committed.
