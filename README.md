# VerdaSense Clinic

**The doctor's side of VerdaSense: a web dashboard where clinicians review the wound checks patients take at home, and leave a note on each one.**

You can access the deployed website here ! --> [Live Website](https://verdasense-doctor.vercel.app) 
Would love to hear any feedback about it ^^

---

[VerdaSense](https://github.com/iwin10s/VerdaSense) is a mobile app. Patients photograph a
chronic wound and AI outlines it, measures its area in cm² and classifies its tissue.
VerdaSense Clinic keeps a clinician in the loop. Doctors see every check, judge the AI's
output and write a note. The note appears in the patient's app within seconds.

The website and the app are both clients of the same Supabase project and never call each
other.

```
 Patient app (Flutter) ──┐                       ┌── VerdaSense Clinic (this repo)
                         ▼                       ▼
                 ┌─────────────────────────────────────┐
                 │ Supabase: Auth · Postgres + RLS ·    │
                 │ Storage · Realtime · Edge Functions  │
                 └─────────────────────────────────────┘
```

## What doctors can do

- **Patients:** a list of patients, searchable by name, updated live as new checks come in.
- **Checks:** each wound check with its photo, AI outline and tissue breakdown (granulation,
  slough, necrotic), its area in cm², and the patient's confirmed T.I.M.E. assessment.
- **Progress:** area over time and the trend (*Getting smaller*, *No clear change*, *Getting
  larger*), the total reduction since the first check, and the change in tissue in percentage
  points.
- **Notes:** one note per check. Unsaved drafts are restored, and the site warns before you
  leave a page with unsaved changes. The latest AI dressing recommendation is shown alongside
  for reference (read-only).
- **Appointments:** upcoming and past clinic appointments (read-only), matched against the
  clinic's Google Calendar through an Edge Function. If the calendar can't be reached, the
  page shows an error state.
- **Accounts:** sign in, plus password reset by email.

## Tech stack

| Area | Tech |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Data | `@supabase/ssr`, TanStack Query, Zod |
| UI | Tailwind CSS 4, design tokens, Recharts, lucide icons, React Hook Form |
| Backend | Supabase: Postgres + RLS, Realtime, Storage, Edge Functions (Deno) |
| Testing | Vitest, Testing Library, Playwright, local Supabase stack |
| Quality | ESLint with custom rules, Prettier, `tsc --noEmit` |

## Project structure

```
app/            routes: (auth) sign-in and password reset; (dashboard) patients, patient detail, appointments
features/       one folder per screen: patients, patient-detail, appointments, auth, shell
components/     presentational UI: ui/, layout/, wound/
data/           repositories (Supabase and sample), Realtime, storage, sessions
lib/            measurement maths (ported from the app), formatting, helpers
styles/         design tokens
supabase/       migrations, preflight checks, the list-clinic-events Edge Function
eslint-rules/   custom lint rules for the design tokens
scripts/access/ the access-check runner
tests/          end-to-end, access, migration and scenario tests
docs/           access reports, fidelity screenshots, recommendation contract
```

## Running it locally

<details>
<summary>Setup instructions</summary>

**Prerequisites:** Node.js 24 or later, and a Supabase project (or none at all, using sample
mode).

```bash
git clone https://github.com/iwin10s/verdasense-doctor.git
cd verdasense-doctor
npm install
cp .env.example .env.local
```

`.env.local`:

```env
DATA_SOURCE=sample                     # or: supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Only the **publishable** Supabase key goes here. The service-role key never goes in this repo
or in the hosting settings.

```bash
npm run dev:sample      # demo data, no backend needed
npm run dev             # against Supabase
npm run lint && npm run typecheck && npm test
npm run test:e2e        # Playwright
npm run build && npm run check:bundle
```

**Backend:** apply `supabase/migrations/` (run `supabase/preflight/` first), and deploy the
`list-clinic-events` Edge Function. The patient app's repo holds the core schema and the
appointment functions.

</details>

Thanks for reading! :)