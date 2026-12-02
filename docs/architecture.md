# System Architecture

## Moving Pieces

```mermaid
flowchart LR
    Browser["React 19 SPA (Vercel)\nRecharts · Three.js · DayPicker"] -->|"HTTPS JSON + JWT (Bearer / Cookie)"| API["Express 5 REST API (Render :4000)\nZod · Auth/RBAC · Maintenance Engine"]
    GH["GitHub Actions Cron (*/14m)"] -.->|"GET /api/health"| API
    API -->|"14m Self-Ping (RENDER_EXTERNAL_URL)"| API
    API -->|"Prisma + @prisma/adapter-pg\n(withDatabaseRetry, 15s timeout)"| Neon["Neon PostgreSQL\nRelational Schema + Immutability Trigger"]
```

| Component | Runtime Location  | Key Responsibilities                                                       |
| --------- | ----------------- | -------------------------------------------------------------------------- |
| Client    | Browser (Vercel)  | Role-scoped SPA, 3D WebGL showcase, Recharts, `+91` form validation, theme |
| API       | Render Web Server | JWT + `RevokedToken` checks, `APPROVED` gating, Zod, CSV ops, 14m cron     |
| Database  | Neon PostgreSQL   | ACID transactions, `Restrict` FKs, cycle keys, SQL audit trigger           |

---

## Representative Request Path (`IN_SERVICE -> COMPLETED`)

1. **Action (Client):** Assigned technician (or Fleet Manager) clicks **Complete Service** on `/services/:id` ([ServiceDetailPage.jsx](file:///c:/Users/26anm/Desktop/busy-assignment/client/src/pages/ServiceDetailPage.jsx)), sets completion date, `completedOdometer`, `laborCostInr`, and optional note.
2. **HTTP Request:** `POST /api/services/:id/transition` sends `{ status: "COMPLETED", serviceDate, completedOdometer, laborCostInr, note }` with `Authorization: Bearer <token>`.
3. **Middleware Chain:**
   - `authenticate` ([auth.js](file:///c:/Users/26anm/Desktop/busy-assignment/server/src/middleware/auth.js)): verifies JWT signature, checks `jti` against `RevokedToken`, loads `User`, enforces `status === "APPROVED"`.
   - `validate` ([validate.js](file:///c:/Users/26anm/Desktop/busy-assignment/server/src/middleware/validate.js)): validates UUID param + `transitionServiceSchema`.
4. **Transactional Business Logic (`services.service.js`):**
   - Verifies record is `IN_SERVICE`, caller is `FLEET_MANAGER` or assigned via `TechnicianAssignment`, and `completedOdometer >= vehicle.currentOdometer`.
   - Updates `ServiceRecord` (`status: "COMPLETED"`, timestamps, `completedOdometer`, `laborCostInr`).
   - Resets `Vehicle` maintenance baselines (`lastServiceDate`, `lastServiceOdometer`, monotonic `currentOdometer`).
   - Appends an immutable `STATUS_CHANGED` row to `ServiceTimelineEvent`.
5. **Response & UI Sync:** Returns `200 OK { success: true, data: { service } }`; client refreshes timeline entries, labor/parts totals, and alert badge counts.

---

## Intentionally Not Built

| Omitted Item                        | Rationale                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------- |
| `SUPERADMIN` manager verification   | Single pre-seeded manager kept scope focused on the 9 stretch workflows     |
| SMS / Email OTP & Mapbox tiles      | Zero external paid API keys required (`DATABASE_URL` + `JWT_SECRET` only)   |
| Separate Redis / BullMQ job cluster | Write-time transactional sync + Postgres indexes handle fleet loads cleanly |
