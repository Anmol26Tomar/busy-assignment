# Engineering Decisions

## Decision Index

| #   | Area                    | Choice Made                                            | Reversed? |
| -   | ----------------------  | -----------------------------------------------------  | --------- |
| 1   | Audit Log Immutability  | Postgres `UPDATE/DELETE` trigger + zero API routes     | No        |
| 2   | Overdue Alert Scope     | 1:1 `OverdueAlert` keyed by `(vehicleId, cycleNumber)` | No        |
| 3   | Public Signup & Roles   | Locked `/signup` to `TECHNICIAN` (`PENDING` approval)  | **Yes**   |
| 4   | Maintenance Evaluation  | Transactional write hooks + `/maintenance/evaluate`    | No        |
| 5   | Neon & Render Cold Wake | `15s` pool timeout + `withDatabaseRetry` + 14m cron    | No        |
| 6   | Visual Theme & Map UI   | Monochrome dark/light theme + internal SVG India map   | No        |

---

## Decision 1 — Immutability Enforced in Postgres + App Code (`ServiceTimelineEvent`)

- **Chose:** Two-layer enforcement — zero `PATCH`/`DELETE` routes in Express plus a PostgreSQL trigger (`service_timeline_event_immutable`) blocking row updates/deletes directly in the database.
- **Rejected:** Application-only guards or soft-delete `deletedAt` flags.
- **Why:** Guarantees even raw queries or future code edits cannot alter maintenance history. *(Side effect: `seed.js` resets via `TRUNCATE TABLE ... RESTART IDENTITY CASCADE` instead of per-row `deleteMany`.)*

---

## Decision 2 — Cycle-Scoped `OverdueAlert` Table vs Flag on `Vehicle`

- **Chose:** Dedicated `OverdueAlert` table linked 1:1 to `ServiceRecord` with a unique `(vehicleId, cycleNumber)` key and `isDismissed` boolean.
- **Rejected:** A simple `alertDismissed` flag on `Vehicle` or deleting dismissed alert rows.
- **Why:** Spec #10 requires dismissal to silence only the *current* cycle so the next overdue service cycle surfaces a fresh alert. Keying by `cycleNumber` handles recurring cycles cleanly while keeping audit history.

---

## Decision 3 — Technician-Only Signup With Manager Approval Gate

- **Chose (initially):** Open `/signup` letting anyone pick `Fleet Manager` or `Technician` and immediately issuing a JWT.
- **Rejected (initially):** Admin-only creation via `/api/auth/register`.
- **Later reversed:** Reversed open role selection after realizing random visitors self-registering as `Fleet Manager` broke realistic RBAC and cluttered the manager roster. Updated `signupSchema`, `auth.service.js`, `LoginPage.jsx`, and `DashboardPage.jsx` so public signup only registers **Technicians** (`status: "PENDING"`, no JWT issued), unverified logins get `403`, and the Fleet Manager approves or declines signups from the Dashboard.

---

## Decision 4 — Evaluate-on-Write + On-Demand Engine vs Background Queue

- **Chose:** Running due/overdue sync inside write transactions (vehicle creation, odometer updates, CSV import, service completion) plus `POST /api/maintenance/evaluate`.
- **Rejected:** Mandatory Redis + BullMQ / standalone worker containers.
- **Why:** Eliminates extra infra on Render free tier and ensures odometer updates flag `DUE` / `OVERDUE` immediately in the same HTTP response.

---

## Decision 5 — Neon Cold-Wake Retry + Render 14-Minute Keep-Alive

- **Chose:** Wrapping Prisma operations in `withDatabaseRetry` (`retries: 3`, matching `P1001`, `"connection terminated"`, `"connection timeout"`), raising `connectionTimeoutMillis` to `15000ms` in [prisma.js](file:///c:/Users/26anm/Desktop/busy-assignment/server/src/db/prisma.js), and adding a 14-minute `/api/health` ping in [keepAlive.js](file:///c:/Users/26anm/Desktop/busy-assignment/server/src/utils/keepAlive.js) + [keep-alive.yml](file:///c:/Users/26anm/Desktop/busy-assignment/.github/workflows/keep-alive.yml).
- **Rejected:** Leaving default `pg` pool timeouts (`2–8s`) and accepting Render's 15-minute idle spin-down.
- **Why:** Real usage against Neon + Render hit cold-start drops (`Can't reach database server`) on first load; retry + keep-alive resolved both cleanly.

---

## Decision 6 — High-Contrast Monochrome Dark Mode & Internal SVG Map

- **Chose:** Stone/zinc monochrome surfaces (`#f7f7f5` light, `zinc-950` dark) with `#13342e` forest-slate light buttons and white-on-black dark controls, plus a lat/lng-projected SVG corridor map.
- **Rejected:** Neon multi-color dark palettes and external Mapbox/Google Maps SDK dependencies.
- **Why:** Keeps dense data tables readable in both themes and guarantees live GPS views work cleanly with zero tile API keys.
