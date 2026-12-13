# IMO dz

A private progress-tracking and meeting platform for one small student project group (3 students) and their professor.

- Students pick a **category** (e.g. **DB**), add a **task**, submit their work, comment, declare availability, and respond to meeting invitations.
- The professor tracks verified progress per category and per student, reviews submissions, comments, and is the **only person who can create, confirm, reschedule, or cancel a meeting**.
- A meeting cannot be confirmed until **all three students** mark themselves **Available**. A student who is not available must add a comment and can suggest another time (for example, **one hour later**); the professor can adopt the suggestion as a new proposal.
- Meetings use an **external link** (Google Meet / Zoom / Teams).
- The interface is available in **French and English** (French by default, switchable from the sidebar), and all dates use the **Africa/Algiers** time zone.
- A **light (white) and dark (black) theme** is available from the sidebar, the login page and the mobile header. The choice is remembered in the browser.
- No course name and no numeric grades are used.

The application is implemented as a working MVP. See [SOLUTION_DESIGN.md](./SOLUTION_DESIGN.md) for the full design, [REVIEW_CHECKLIST.md](./REVIEW_CHECKLIST.md) for the decision sheet, and **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the complete Supabase + Vercel deployment guide.

## Local setup

Requirements: Node.js 20+, npm, and a PostgreSQL database (Supabase is the recommended free option).

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env
# fill DATABASE_URL, DIRECT_URL, AUTH_SECRET in .env
npx prisma generate
npm run db:push               # create the tables
npm run bootstrap             # create the real professor + group
npm run dev                   # http://localhost:3000
```

The Prisma schema is configured for **PostgreSQL** and reads `DATABASE_URL` (runtime, pooled) and `DIRECT_URL` (schema operations). The full production procedure is in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

### Offline SQLite demo (optional)

If you do not want a database server yet:

1. In `prisma/schema.prisma`, set `provider = "sqlite"` and remove the `directUrl` line.
2. In `.env`, set `DATABASE_URL="file:./dev.db"` and delete `DIRECT_URL`.
3. Run:

```bash
npm run setup:demo
npm run dev
```

The SQLite demo seeds sample categories, tasks, meetings and the demo accounts listed below. Database files and `.env` are ignored by Git.

## Design and themes

- Warm editorial design system: cream canvas, terracotta accent, olive/charcoal contrast, and **Inter** throughout.
- Tailwind's `slate`, `brand`, `emerald`, `amber`, `rose` and `blue` ramps are remapped in `tailwind.config.ts` to warm tones, so every page shares the same palette.
- **Light theme** (cream surfaces) and **dark theme** (warm charcoal surfaces) with a terracotta accent.
- Sticky sidebar, workspace top bar, dashboard stat cards, a real weekly progress chart and a priority-task list.
- The theme toggle is available on the login page, in the desktop sidebar and in the mobile header.
- The preference is stored in `localStorage` (and a cookie fallback) and applied before the page paints, so there is no white flash on reload.
- The login page mirrors the reference design: cream sign-in form on the left, dark editorial panel with a weekly momentum preview on the right, password visibility toggle, and optional one-click demo account filling (shown only when `SHOW_DEMO_ACCOUNTS=true`).

## Demo accounts

These accounts exist only after running `npm run db:seed` on a disposable database. They are not created by `npm run bootstrap`.

| Role | Email | Password |
| --- | --- | --- |
| Professor | `professor@imo.dz` | `prof1234` |
| Student | `sara@imo.dz` | `student123` |
| Student | `omar@imo.dz` | `student123` |
| Student | `lina@imo.dz` | `student123` |

The seed creates categories, sample tasks and submissions, a completed kick-off meeting, an upcoming meeting with a suggested new time, availability slots, and notifications.

Emails are not sent in the MVP. Instead, invitations and meeting links are surfaced in the application, and in-app notifications are generated for the concerned users.

## Available flows

- **Auth**: email/password login with an HTTP-only JWT cookie (`jose` + `bcryptjs`), logout, invitation acceptance, and per-user language preference. Failed logins are rate-limited by locking the account for 15 minutes after 5 attempts, and users can change their own password from Settings.
- **Tasks**: create under a category, assign to a student, set an optional due date, move through `TODO → IN_PROGRESS → SUBMITTED → APPROVED` (or `CHANGES_REQUESTED`), attach an evidence URL and a note, comment, and delete.
- **Professor review**: approve a submission or request changes, with a required comment for change requests. Only the professor can review, and only the assigned student can submit.
- **Meetings**: professor creates a meeting with an external link and a first proposal. Students respond `AVAILABLE`, `TENTATIVE`, or `UNAVAILABLE`; `UNAVAILABLE` requires a comment and allows suggesting a new start/end. The professor can adopt a suggestion (creating a new proposal version and resetting responses), reschedule, cancel, or complete the meeting. Confirmation is disabled until all students are available. Responses are frozen once a meeting is confirmed, cancelled, or completed.
- **Availability**: students publish weekly availability slots; the professor gets a group overview.
- **Notifications**: role-aware in-app notifications with per-item and mark-all-read actions.
- **Members & invites**: professor can invite students by email and manage the group (maximum 3 students).
- **Settings**: display name, interface language, and password change.
- **Activity log**: key actions are recorded in the database.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # production server (after build)
npm run typecheck  # TypeScript check (no emit)
npm run setup      # generate client + create/update tables (safe)
npm run setup:demo # same + demo seed (destructive; local/demo only)
npm run db:push    # apply schema changes
npm run db:seed    # reseed demo data (deletes existing data)
npm run db:studio  # Prisma Studio
npm run bootstrap  # create the first professor + group without deleting data
npm run reset:password # emergency password reset (RESET_EMAIL + RESET_PASSWORD)
npm run test:smoke # authenticated page-render smoke test
npm run test:db    # checks both database URLs connect (read-only)
npm run test:e2e   # full browser flow
npm run test:visual        # light/dark theme + screenshot check
npm run test:prod-login    # verifies the real professor login from .env
```

`npm run bootstrap` reads `PROFESSOR_EMAIL`, `PROFESSOR_PASSWORD`, `PROFESSOR_NAME` and `GROUP_NAME` from the environment. Use it for production instead of `db:seed`, which deletes all existing data.

## Tests

With a production server running on `http://localhost:3000`:

```bash
node scripts/smoke.mjs   # authenticated page-render smoke test
node scripts/check-db.mjs # verifies DATABASE_URL and DIRECT_URL (read-only)
node scripts/e2e.mjs     # full browser flow (requires Google Chrome)
node scripts/visual-check.mjs          # theme persistence + screenshots in screenshots/
node scripts/verify-production-login.mjs  # logs in with PROFESSOR_EMAIL/PASSWORD from .env
```

The smoke test uses the seed demo accounts. The production login check reads the real professor credentials from `.env` and confirms that demo shortcuts are hidden.

The end-to-end test creates and reviews a task, exercises the meeting response rules and the confirmation hard block, confirms a meeting, checks role restrictions, and switches language. It mutates the database; run it only on a disposable demo database, then use `npx prisma db push --force-reset --skip-generate && npm run db:seed` to restore the seed state. Never run it against the live team database.

## Project structure

```
prisma/
  schema.prisma      data model (users, groups, categories, tasks, meetings, proposals, responses, …)
  seed.ts            demo data (destructive — local/demo only)
  bootstrap.ts       safe production bootstrap (professor + group)
src/
  app/
    login/           redesigned sign-in page
    invite/[token]/  invite acceptance
    (app)/           authenticated pages: dashboard, tasks, meetings, availability, notifications, members, settings
    actions/         server actions for auth, tasks, meetings, categories, members, settings
  components/        UI primitives, app shell, theme switcher, login form
  lib/               auth context, JWT session, Prisma client, i18n dictionaries, dates, permissions
scripts/
  smoke.mjs                 authenticated page smoke test
  e2e.mjs                   Playwright browser flow
  visual-check.mjs          theme persistence and screenshot check
  verify-production-login.mjs  real professor login check from .env
```

## Notes and limitations

- File uploads are represented by **evidence links** rather than stored files in this MVP.
- Production data lives in a hosted PostgreSQL database (Supabase by default). SQLite remains an optional offline demo; serverless deployment (e.g. Vercel) requires PostgreSQL because the filesystem is not persistent.
- There is exactly one group, with a maximum of 3 students and equal permissions for all of them.
- Security defaults: HTTP-only session cookie, bcrypt cost 12, account lockout after 5 failed logins, server-side role checks on every action, strict security headers (CSP, HSTS in production, `X-Frame-Options: DENY`), and a startup check that refuses to run in production without a strong `AUTH_SECRET`.
- If a user forgets their password, the professor (or the operator) can run `npm run reset:password` with `RESET_EMAIL` and `RESET_PASSWORD`; it also clears the lockout.
