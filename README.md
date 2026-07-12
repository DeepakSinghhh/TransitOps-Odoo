# TransitOps — Smart Transport Operations Platform

TransitOps is a centralized fleet operations platform that digitizes vehicle, driver, dispatch, maintenance, and expense management while enforcing core business rules automatically — built for the [Hackathon Name] hackathon (8-hour build).

Built to solve a real problem: logistics companies running fleets off spreadsheets and paper logbooks, leading to scheduling conflicts, overloaded vehicles, expired licenses going unnoticed, and no visibility into true operating cost.

---

## Live Demo

- **App**: [your deployed URL here]
- **Test accounts**:
  | Role | Email | Password |
  |---|---|---|
  | Fleet Manager | fleetmanager@demo.com | demo1234 |
  | Dispatcher | dispatcher@demo.com | demo1234 |
  | Safety Officer | safety@demo.com | demo1234 |
  | Financial Analyst | finance@demo.com | demo1234 |

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Backend / DB | Supabase (Postgres, Auth, Row-Level Security, Storage, Edge Functions) |
| Charts | Recharts |
| PDF Export | jsPDF + jspdf-autotable |
| Email | Resend (via Supabase Edge Function) |
| Deployment | Vercel (frontend) + Supabase Cloud (backend) |

Postgres was chosen over a hand-rolled backend so that **business rules live in the database itself** (via functions and triggers) rather than only in the UI — meaning the rules can't be bypassed by a bad frontend request.

---

## Core Features (Mandatory Deliverables)

- ✅ Responsive web interface (desktop + mobile nav)
- ✅ Authentication with Role-Based Access Control (4 roles, enforced via Postgres RLS — not just hidden UI)
- ✅ Full CRUD for Vehicles and Drivers (create, edit, status change, delete)
- ✅ Trip Management with live validation (capacity, availability, license, status checks)
- ✅ Automatic status transitions on dispatch / complete / cancel
- ✅ Maintenance workflow (auto-locks vehicle out of dispatch pool)
- ✅ Fuel & Expense tracking with combined operational cost per vehicle
- ✅ Dashboard with KPIs + filters (type, status, region)

## Bonus Features

- ✅ Charts & visual analytics (cost-by-vehicle bar chart, top-costliest list)
- ✅ CSV + PDF export of reports
- ✅ Email reminders for expiring driver licenses (Supabase Edge Function + Resend, manual trigger or daily cron)
- ✅ Vehicle document management (upload/view/delete via Supabase Storage)
- ✅ Search, filter, and sort across Vehicles and Drivers
- ✅ Dark mode (default) with light/dark toggle

---

## Roles & Access

| Role | Access |
|---|---|
| **Fleet Manager** | Full access — vehicles, drivers, maintenance, settings, reports |
| **Dispatcher** | Dashboard, Fleet (read), Drivers (read), Trips (full) |
| **Safety Officer** | Drivers (full), compliance/license tracking |
| **Financial Analyst** | Fuel & Expenses, Analytics (read/write on cost data) |

Access is enforced at two levels:
1. **UI level** — sidebar only shows links relevant to the logged-in role
2. **Database level** — Postgres Row-Level Security policies restrict inserts/updates/deletes per role, so access can't be bypassed by calling the API directly

---

## Business Rules (enforced in Postgres, not just the frontend)

- Vehicle registration number must be unique
- Retired or In Shop vehicles never appear in trip dispatch selection
- Drivers with expired licenses or Suspended status cannot be assigned to trips
- A driver or vehicle already On Trip cannot be assigned to another trip
- Cargo weight cannot exceed a vehicle's max load capacity
- Dispatching a trip → vehicle + driver auto-set to On Trip
- Completing a trip → vehicle + driver auto-reset to Available
- Cancelling a dispatched trip → vehicle + driver restored to Available
- Creating an active maintenance record → vehicle auto-set to In Shop
- Closing maintenance → vehicle restored to Available (unless Retired)

These are implemented as **Postgres functions** (`dispatch_trip`, `complete_trip`, `cancel_trip`) and **triggers** (on `maintenance_logs`), called via `supabase.rpc()`, so every transition is atomic and can't be left in an inconsistent state.

---

## Local Setup

### 1. Clone & install

```bash
git clone <your-repo-url>
cd transitops
npm install
```

### 2. Create a Supabase project

Go to [supabase.com](https://supabase.com) → New Project. Copy your **Project URL** and **anon public key** from Project Settings → API.

### 3. Environment variables

Create `.env.local` in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 4. Set up the database

Open Supabase → SQL Editor, and run the schema file in order:

```
supabase/schema.sql
```

This creates all tables, enums, the rule-engine functions, triggers, and RLS policies.

### 5. (Optional) Disable email confirmation for faster testing

Supabase Dashboard → Authentication → Providers → Email → turn off **Confirm email**, so signups work instantly without needing to click a verification link.

### 6. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

### 7. Create your first account

Sign up on the login screen, selecting **Fleet Manager** as the role, to get full access immediately.

---

## Optional: Email Reminders Setup

1. Sign up at [resend.com](https://resend.com), grab an API key
2. Deploy the edge function:
```bash
   npx supabase functions deploy license-reminder
   npx supabase secrets set RESEND_API_KEY=your_resend_key
```
3. Trigger manually from the Drivers page ("Send License Reminders" button), or schedule daily via `pg_cron` (see `supabase/schema.sql` comments for the cron snippet)

---

## Optional: Vehicle Documents Setup

In Supabase Dashboard → Storage, create a public bucket named `vehicle-docs`. Document metadata is tracked in the `vehicle_documents` table (included in `schema.sql`).

---

## Project Structure

```
app/
  login/                    → auth page (sign in / sign up with role selection)
  dashboard/
    layout.tsx              → role-filtered sidebar + mobile nav
    page.tsx                → KPI dashboard with filters
    vehicles/                → vehicle registry (CRUD, search, sort, status)
    drivers/                 → driver profiles (CRUD, search, sort, status)
    trips/                    → trip dispatcher (create, dispatch, complete, cancel)
    maintenance/              → maintenance log + vehicle status lock
    fuel/                       → fuel logs, expenses, combined cost view
    reports/                     → analytics, charts, CSV/PDF export
    settings/                    → user role management (RBAC admin)
lib/supabase/               → Supabase client (browser + server)
types/db.ts                 → shared TypeScript types
supabase/
  schema.sql                → full DB schema, rule-engine functions, RLS policies
  functions/license-reminder/ → edge function for expiring-license emails
middleware.ts                → route protection (redirects unauthenticated users)
```

---

## Example Workflow (matches the hackathon brief, Section 5)

1. Register vehicle `Van-05`, max capacity 500 kg → status `Available`
2. Register driver `Alex` with a valid license
3. Create a trip with cargo weight 450 kg
4. System validates 450 ≤ 500 and allows dispatch
5. Vehicle + driver automatically become `On Trip`
6. Complete the trip, entering final odometer + fuel consumed
7. Vehicle + driver automatically return to `Available`
8. Log a maintenance record (e.g., Oil Change) → vehicle becomes `In Shop`, hidden from dispatch
9. Reports update operational cost and fuel efficiency

This exact flow is what the app is built and tested around.

---

## Known Limitations

- RLS grants broad read access to all authenticated users across tables (writes are role-restricted); tighter row-level read scoping could be added post-hackathon
- Fuel efficiency and Vehicle ROI metrics require a `revenue` field on trips, which isn't part of the current mandatory schema
- Light mode toggle exists in the UI but full light-theme styling isn't applied across every page (app defaults to dark)

---

## Team

Built by **[Team Chaitanya / your team name]** for [Hackathon name], [date].

- [Your name] — Full-stack development
