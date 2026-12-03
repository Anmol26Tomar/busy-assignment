# FleetOps — Submission

## Links

| Resource              | URL                                             |
| --------------------- | ----------------------------------------------- |
| **GitHub Repository** | https://github.com/Anmol26Tomar/busy-assignment |
| **Live Application**  | https://client-nine-beta-44.vercel.app/         |

---

## Notes for the Reviewer

- **Cold-start handling (Render + Neon):** Backend is hosted on Render with Neon serverless PostgreSQL. A 14-minute keep-alive ping (`server/src/utils/keepAlive.js` + `.github/workflows/keep-alive.yml`) hits `/api/health` to prevent Render spin-down, and Prisma retries transient Neon wake timeouts (`15s` pool timeout, 3 retries via `withDatabaseRetry`).
- **Technician signup gating:** Public signup on `/signup` creates `TECHNICIAN` accounts in `PENDING` status only (no JWT returned). Pending users are blocked (`403`) until the Fleet Manager approves them under **Pending Technician Verifications** on `/dashboard`.
  - One pending technician (**Sneha Patil**, `sneha.patil@fleetops.in` / `Tech123!`) is already in the live queue so you can verify her and test signing in immediately.
- **Indian context:** Distances (`km`), currency (`₹ / INR`), RTO plates (`MH12 AB 4821`, `UP32 CD 7390`, etc.), locked `+91` 10-digit mobile numbers, and vehicle models follow Indian commercial fleet standards.

---

## Demo Credentials

All 5 approved demo cards support one-click auto-fill on `/login`.

| Role                 | Name                | Email                        | Password      | Status                    |
| -------------------- | ------------------- | ---------------------------- | ------------- | ------------------------- |
| Fleet Manager        | Rajesh Sharma       | `rajesh.manager@fleetops.in` | `Manager123!` | Approved (single manager) |
| Technician           | Priya Nair          | `priya.tech@fleetops.in`     | `Tech123!`    | Approved                  |
| Technician           | Arjun Deshmukh      | `arjun.tech@fleetops.in`     | `Tech123!`    | Approved                  |
| Technician           | Karthik Subramanian | `karthik.tech@fleetops.in`   | `Tech123!`    | Approved                  |
| Technician           | Ananya Verma        | `ananya.tech@fleetops.in`    | `Tech123!`    | Approved                  |
| Technician           | Rohan Kulkarni      | `rohan.kulkarni@fleetops.in` | `Tech123!`    | Approved                  |
| Technician *(Queue)* | Sneha Patil         | `sneha.patil@fleetops.in`    | `Tech123!`    | Pending Approval          |

---

## Tech Stack

| Layer    | Stack                                                                   | Rationale                                                  |
| -------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| Frontend | React 19, Vite, Tailwind, Recharts, Three.js, Framer Motion, Day Picker | Monochrome dark/light UI, charts, 3D truck, calendar input |
| Backend  | Node.js, Express 5, Zod, JWT, `bcryptjs`                                | Modular REST API, schema validation, RBAC, token blocklist |
| Database | Neon PostgreSQL, Prisma (`@prisma/adapter-pg`)                          | Relational integrity + SQL trigger on immutable timeline   |
| Hosting  | Vercel (Frontend), Render (API), GitHub Actions cron                    | Clean env split + automated 14-minute keep-alive pings     |

---

## Goal Checklist

| #       | Goal                       | Status | Summary                                                           |
| ------- | -------------------------- | ------ | ----------------------------------------------------------------- |
| 1       | Accounts & Roles           | Done   | Server RBAC, `RevokedToken` logout, manager approval queue        |
| 2       | Vehicles                   | Done   | CRUD, dual intervals, monotonic odometer, archive/restore         |
| 3       | Service Records            | Done   | Work orders, assigned-tech updates, vehicle history & details     |
| 4       | Service Lifecycle          | Done   | `DUE -> BOOKED -> IN_SERVICE -> COMPLETED`; resets both intervals |
| 5       | Technician Assignments     | Done   | M2M join table, manager-only assign/unassign, `/my-services`      |
| 6       | Search, Filter & Paging    | Done   | Server-side search, filters, sorting, pagination via `/services`  |
| 7       | Odometer CSV Import/Export | Done   | Per-row partial-success CSV import; full history CSV export       |
| 8       | Dashboard Analytics        | Done   | KPI cards, status/tech breakdowns, 8-week cadence bar chart       |
| 9       | Immutable Timeline         | Done   | Append-only `ServiceTimelineEvent` blocked by SQL trigger & API   |
| 10      | Overdue Service Alerts     | Done   | Cycle-scoped `(vehicleId, cycleNumber)` alerts & dismiss          |
| Stretch | All 9 Stretch Extensions   | Done   | Trips, fuel, parts, checklists, renewals, TCO, drivers, GPS, OEM  |

---

## Time Actually Spent

Roughly **18–20 hours** total:
- **~8 hrs:** Prisma schema, SQL immutability trigger, state machine engine, RBAC, CSV ops, and backend integration tests.
- **~12 hrs:** Monochrome UI pass, calendars, Recharts labels, Three.js showcase, all 9 stretch tabs, Indian fleet repopulation, validation tightening, and Render keep-alive cron.

---

## What Would I Do Next, With 12 More Hours?

- **Add a `SUPERADMIN` tier to verify Fleet Manager signups:** Right now there is just one dummy pre-seeded Fleet Manager (`Rajesh Sharma`), and public manager signup is disabled. While technicians go through a realistic manager-approval flow, manager onboarding itself has no verification above it. With 12 more hours, I'd add a `SUPERADMIN` role and dashboard where Fleet Managers can register, get vetted/verified by a Superadmin, and run independent fleet organizations.
- **Short-lived caching for dashboard & analytics:** Dashboard summary, 8-week cadence charts, and Fleet Hub TCO rollups currently re-aggregate from Postgres on every page visit. Adding a short-TTL Redis (or in-memory) cache invalidated on service completion, fuel entry, or vehicle updates would cut repeat Neon round-trips down noticeably.
- **Consistent server-side pagination everywhere:** `/services`, `/vehicles`, and `/my-services` already paginate cleanly, whereas Alerts, Fleet Hub tables (renewals, warranty/recalls), Trips, Parts, and Inspections still load larger chunks at once (`limit=50`). Extending cursor/page pagination across all remaining tables would keep payload sizes flat as fleet history scales.
- **Guard against concurrent clicks & race conditions:** Most action buttons disable while a request is in flight, but rapid double-clicks, two tabs, or two managers acting on the same record at once can still race. I'd add optimistic version checks (`updatedAt` / row `version`), DB-level atomic stock guards on parts issuance, and idempotency keys on mutations like service transitions and technician approvals.
- **Automated cron + WebSocket GPS updates:** Replace on-demand `/maintenance/evaluate` and manual GPS pings with scheduled background evaluation and live socket updates.
- **Document & receipt uploads:** Attach PDFs/images for insurance, PUC, and bay invoices instead of dates and reference strings alone.

---

## What Am I Least Happy With (and Why)?

- **Projected SVG map instead of live tiles:** Plots real Indian city lat/lng cleanly with zero API keys, though Leaflet/Mapbox road tiles would feel much sharper.
- **Single-chunk Vite bundle (`~1.1 MB`):** Bundling Three.js, Recharts, and Framer Motion upfront works fine locally, though `React.lazy` splitting would halve initial load.
- **Remote Neon test run time (~4 min):** Serial integration tests against hosted Neon prove real SQL triggers and pooling work, even though a local Postgres container would run much faster.
