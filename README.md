# Lead Prequalification Tool

A mobile-first form homeowners fill out on a remodeler's website. It grades
each lead A/B/C with simple rules, then emails the remodeler a short AI
written brief so they can skip tire-kickers. Built to be reused for many
remodeling clients by editing one config file per client.

This README assumes no prior experience — it spells out every step.

## How it works, in short

1. Homeowner fills out the form (project type → optional photos → a few
   questions → contact info).
2. The server grades the lead A/B/C using plain rules in [lib/grading.js](lib/grading.js) — no AI involved in grading.
3. Claude writes a short summary of the project for the remodeler (never a price estimate).
4. An email goes to the remodeler with the grade, all the answers, the AI summary, and the photos attached.
5. The submission (not the photos) is saved to a database so you can build a monthly report later.
6. The homeowner sees either a "Book your consultation" button (A/B leads) or a short thank-you message (C leads).

## The pieces this uses

- **Next.js** — the web app itself (the form + the server code that handles a submission). One project, one language (JavaScript).
- **Claude API (Anthropic)** — writes the 4-6 sentence summary. Runs only on the server; the key never reaches the browser.
- **Resend** — sends the email to the remodeler.
- **Supabase** — stores each submission (a free hosted database with a spreadsheet-like table viewer, no SQL required to read it).
- **Vercel** — hosts the site for free.

Photos are never saved anywhere — they're read in memory just long enough to attach them to the email, then discarded when the request finishes.

## 1. One-time setup: create your free accounts

You need three accounts. Each takes a couple of minutes.

### Anthropic (for the AI summary)

1. Go to [console.anthropic.com](https://console.anthropic.com) and sign up / log in.
2. Add a small amount of billing credit (the API is pay-per-use; this app's usage per lead costs a fraction of a cent).
3. Go to **API Keys** → **Create Key**. Copy it somewhere safe — you'll paste it into `.env.local` in step 2 below.

### Resend (for sending the email)

1. Go to [resend.com](https://resend.com) and sign up.
2. Go to **API Keys** → **Create API Key**. Copy it.
3. **Important while testing:** until you verify a custom domain in Resend, you can only send email to the address you signed up with. That's fine for local testing — just set `notificationEmail` in the config file (see below) to your own email while testing. Before handing this to a real client, verify their domain in Resend's **Domains** tab, then update `fromEmail` in their config to use it.

### Supabase (for logging submissions)

1. Go to [supabase.com](https://supabase.com), sign up, and create a new project (pick any name/password/region — the password is just for the project's Postgres database, you won't need it day-to-day).
2. Once the project is ready, open the **SQL Editor** (left sidebar) and run this once, to create the table that stores submissions:

   ```sql
   create table leads (
     id uuid primary key default gen_random_uuid(),
     created_at timestamp with time zone default now(),
     client_id text,
     project_type text,
     description text,
     owns_home text,
     grade text,
     timeline text,
     budget_fit text,
     decision_maker text,
     zip text,
     name text,
     phone text,
     email text,
     brief_sent boolean default false,
     booking_clicked_at timestamp with time zone,
     adjustments_summary text,
     adjusted_savings integer,
     email_optin boolean default false,
     sms_optin boolean default false,
     nurture_active boolean default false,
     booking_confirmed_at timestamp with time zone
   );

   grant all on table leads to service_role;
   ```

   (The `grant` line matters — without it, inserts/reads can silently fail with a `permission denied` error even though the table exists.)

3. Go to **Project Settings → API**. Copy the **Project URL** and the **service_role** key (not the "anon" key — the service role key is the one the server uses; never put it in a browser-facing file).
4. To view your submissions any time: **Table Editor → leads** — it looks and works like a spreadsheet.

## 2. Add your keys locally

In the project folder, copy the example env file:

```bash
cp .env.local.example .env.local
```

Open `.env.local` and paste in the four values you just collected:

```
ANTHROPIC_API_KEY=sk-ant-...
RESEND_API_KEY=re_...
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

`.env.local` is already excluded from git (see `.gitignore`) — it will never be committed or pushed anywhere.

Then open [config/demoRemodelingCo.js](config/demoRemodelingCo.js) and set `notificationEmail` to your own email address so you can see what the remodeler would receive while you test.

## 3. Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you should see the "Demo Remodeling Co." form. Fill it out as if you were a homeowner, in a few different ways:

- A zip code from `serviceAreaZips` in the config, budget "Yes", timeline "0-3 months" → should grade **A** and show the booking button.
- Budget "No", or a zip code not in the list → should grade **C** and show the thank-you message.
- Anything else → **B**.

Check the inbox you set as `notificationEmail` for the brief email, and check your Supabase **Table Editor → leads** table for the logged row.

## 4. Setting this up for a real client

1. Copy `config/demoRemodelingCo.js` to a new file, e.g. `config/yourClientName.js`, and fill in their real business name, brand color, price ranges, service area zips, calendar link, and notification email.
2. Verify their sending domain in Resend, then set `fromEmail` in their config to something like `"Their Business <leads@theirdomain.com>"`.
3. Open [lib/activeClient.js](lib/activeClient.js) and change the import to point at the new config file. That's the only code change needed per client.

## 5. Editing the grading rules

Open [lib/grading.js](lib/grading.js). The rules are written as plain `if` statements with comments — change the logic there directly. It does not use AI, on purpose, so it stays predictable and easy to trust.

## 6. Deploying (free)

1. Create a free [GitHub](https://github.com) account if you don't have one, and push this project to a new repository.
2. Go to [vercel.com](https://vercel.com), sign up (you can use your GitHub login), and click **Add New → Project**, then import your repository.
3. Before the first deploy, add your four environment variables (the same ones from `.env.local`) under **Settings → Environment Variables**.
4. Click **Deploy**. Vercel gives you a free `https://your-project.vercel.app` URL — that's the link you'd put on the remodeler's website (e.g. embedded as a link/button, or in an iframe).

Each time you push a change to GitHub, Vercel redeploys automatically.

## What's intentionally not in V1

Text messages, price estimates, AI-generated renders, a dashboard/report (the data is logged so you can build one later), logins, and CRM integrations.
