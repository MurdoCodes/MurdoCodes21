# MurdoCodes Portfolio

Kinetic-portfolio redesign: Next.js 14 (App Router) + Tailwind + Framer Motion,
with a standalone Express service for the contact form. Project case studies
live in Supabase and are edited from a private dashboard at `/admin`.

## Structure

```
app/                Next.js App Router pages
  page.tsx          Home (hero, about, skills, projects, contact)
  projects/[slug]/  Case-study page per project
  admin/            Login-gated dashboard to create, edit and delete projects
  api/contact/      Route that forwards submissions to the Express service
components/         All UI pieces (Hero, Skills, ProjectCard, AscentRail, etc.)
components/admin/   Dashboard forms and buttons
data/projects.ts    Built-in case studies: the fallback and the initial seed
lib/projects.ts     Reads projects from Supabase, falls back to data/projects.ts
lib/supabase/       Supabase clients (anon, server with cookies, browser)
middleware.ts       Lets only ADMIN_EMAIL into /admin
supabase/schema.sql Projects table, row-level security and admin allowlist
supabase/certificates.sql  Certificates table and image storage bucket
data/certificates.ts       Built-in certificates (images in public/certificates)
server/             Standalone Express API (contact form email sending)
```

## Run the frontend

```bash
npm install
cp .env.example .env.local
npm run dev
```

Visit http://localhost:3000.

## Run the backend (optional for local dev)

The contact form works without this — it just logs to the console if
`EXPRESS_API_URL` isn't set. To wire up real email sending:

```bash
cd server
npm install
cp .env.example .env
# add your Resend API key
npm run dev
```

Then set `EXPRESS_API_URL=http://localhost:3001` in the root `.env.local`.

## Projects in Supabase (optional)

Without Supabase env vars the site shows the four built-in case studies from
`data/projects.ts`. It also falls back to them if Supabase is paused, errors,
or the table is empty. To edit projects from `/admin`:

1. Create a free project at supabase.com.
2. In the SQL editor, run `supabase/schema.sql`, then add your email to the
   allowlist:
   ```sql
   insert into public.admin_allowlist (email)
   values ('you@example.com')
   on conflict (email) do nothing;
   ```
3. Under Authentication → Users, add a user with that email and a password.
4. In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API) and
   `ADMIN_EMAIL` to the same email. Never put the service role key here.
5. Restart `npm run dev`, sign in at `/admin/login`, and click
   **Load built-in case studies** to copy the four projects into Supabase.

### Certificates

Run `supabase/certificates.sql` in the SQL editor too (after `schema.sql`).
It creates the `certificates` table and a public `certificates` storage
bucket that only your admin email can write to. Then open
`/admin/certificates`:

- **Load the built-in certificates** copies the ones in `data/certificates.ts`
  into Supabase so you can edit them.
- Drop Coursera PDFs (or images) on the page to add more. PDFs are converted to
  images in the browser, and the title, date and verify link are read from the
  certificate. Upload a program certificate with its courses and the courses
  are grouped under it.
- Until Supabase has certificates, the site shows the built-in ones.

PDF conversion uses pdf.js. `npm install` copies its worker to
`public/pdf.worker.min.mjs` (see `scripts/copy-pdf-worker.mjs`).

Public pages revalidate every 60 seconds, so a saved edit shows up within a
minute without a redeploy. Images are paths into `public/`, such as
`/projects/ascarma.png`.

Free-plan note: a Supabase project with little activity is paused after about
a week. Data is kept and you can resume it from the dashboard; the site keeps
rendering the built-in case studies meanwhile. Free projects have no automatic
backups.

## Deployment

- Frontend → Vercel (zero-config for Next.js). Add the Supabase and
  `ADMIN_EMAIL` env vars in the Vercel project settings.
- Express service → Railway or Render
- Project data → Supabase (free plan)
