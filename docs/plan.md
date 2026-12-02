# Build Plan & Execution Log

## Session Breakdown

| Session                   | Scope                                                    | Estimated | Actual | Outcome                                                         |
| ------------------------- | -------------------------------------------------------- | --------- | ------ | --------------------------------------------------------------- |
| **1. Foundation & Auth**  | Schema, SQL timeline trigger, JWT/RBAC, Vehicle CRUD     | ~4 hrs    | ~5 hrs | Core tables, `service_timeline_event_immutable`, Sprint 3 suite |
| **2. Engine & Reporting** | Interval engine, 4-stage flow, alerts, CSV import/export | ~5 hrs    | ~6 hrs | `maintenance.engine.js`, cycle alerts, Sprint 4 & 5 suites      |
| **3. UI Finish & 3D**     | Monochrome theme, calendars, Recharts, Three.js, Landing | ~4 hrs    | ~6 hrs | Reference UI layout, `DatePickerField`, frameless 3D truck      |
| **4. Stretch & Polish**   | 9 stretch features, tech approval gate, `+91` validation | ~5 hrs    | ~7 hrs | `Trips & Fuel`, `Parts`, `Checklists`, `Fleet Hub`, keep-alive  |

---

## Build Order & Rationale

- **Data invariants first:** Setting up foreign keys, `Restrict` delete guards, unique `(vehicleId, cycleNumber)` constraints, and the SQL timeline trigger upfront prevented building UI flows around weak backend rules.
- **State engine + backend tests before UI extensions:** Locking down all 30 core & lifecycle tests early meant plugging Trips, Fuel, Parts, Inspections, and Fleet Hub onto `Vehicle` and `ServiceRecord` later caused zero core regressions.
- **Hardening & UX polish last:** Tightening Technician-only pending signup, fixed `+91` 10-digit mobile checks, Neon retry timeouts, and Render's 14-minute keep-alive ping at the end kept manual walkthroughs predictable.

---

## Estimate vs Actual

- **Three.js 3D showcase rewrite:** Replacing the initial broken WebGL fallback box and removing card/caption clutter took ~2 hours beyond estimate.
- **Neon PostgreSQL cold-wake resilience:** Diagnosing intermittent `Can't reach database server` / `Connection terminated due to connection timeout` errors led to raising `connectionTimeoutMillis` to `15s`, expanding transient retry matching, and adding a 14-minute keep-alive ping.

---

## Intentional Scope Cuts

- **Inline SVG India corridor map:** Skipped external Mapbox/Google tile SDKs so GPS tracking works cleanly out of the box with zero paid API keys.
- **Single seeded Fleet Manager instead of `SUPERADMIN` flow:** Blocked public manager signup and verified technicians under one manager to prioritize completing all 9 stretch workflows cleanly.
- **Single Vite entry chunk:** Deferred manual Rollup chunk splitting on Three.js and Recharts to keep build config simple during rapid UI iteration.
