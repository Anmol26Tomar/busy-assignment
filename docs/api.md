# Fleet Maintenance API Documentation

Base URL: `http://localhost:4000/api` (or deployed server URL + `/api`)

## Response Envelope

- **Success:** `{ "success": true, "message?": "...", "data": ..., "meta?": { "total": 0, "page": 1, "limit": 20, "totalPages": 1 } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details?": [...] } }`

Authentication accepts either `Authorization: Bearer <jwt>` or the `HttpOnly` `fleet_token` cookie set on login.

---

## Health & Maintenance Evaluation

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `GET` | `/api/health` | Public | Verifies API and Neon PostgreSQL connectivity |
| `POST` | `/api/maintenance/evaluate` | Fleet Manager | Evaluates all active vehicles for due services and overdue alerts |

---

## Authentication (`/api/auth`)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `POST` | `/api/auth/login` | Public | Authenticates with `{ email, password }`; returns JWT + user |
| `POST` | `/api/auth/register` | Fleet Manager | Creates a `FLEET_MANAGER` or `TECHNICIAN` user |
| `POST` | `/api/auth/logout` | Authenticated | Revokes the active JWT (`jti`) in `RevokedToken` and clears cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns the current authenticated user |
| `GET` | `/api/auth/users` | Fleet Manager | Lists users (optional `?role=TECHNICIAN\|FLEET_MANAGER`) |

---

## Vehicles (`/api/vehicles`)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `GET` | `/api/vehicles` | Authenticated | Paginated list (`?archived=false\|true\|all&search=&page=1&limit=20`). Technicians see only vehicles with records assigned to them. |
| `POST` | `/api/vehicles` | Fleet Manager | Creates a vehicle with intervals and maintenance baseline |
| `POST` | `/api/vehicles/odometer-import` | Fleet Manager | Bulk-updates odometer readings via CSV (`multipart/form-data` `file`, `text/csv`, or `{ csv }`); returns per-row report |
| `GET` | `/api/vehicles/:id` | Authenticated | Vehicle details + service history (`403` for technicians without an assignment on that vehicle) |
| `GET` | `/api/vehicles/:id/services` | Authenticated | Vehicle's paginated/filtered service history |
| `PATCH` | `/api/vehicles/:id` | Fleet Manager | Edits vehicle metadata, intervals, or odometer (rejects lower odometer readings) |
| `POST` | `/api/vehicles/:id/archive` | Fleet Manager | Archives vehicle from default view while keeping service history |
| `POST` | `/api/vehicles/:id/restore` | Fleet Manager | Restores an archived vehicle |
| `DELETE` | `/api/vehicles/:id` | Fleet Manager | Refuses (`409`) deletion when service history or alerts exist |

---

## Service Records, Lifecycle & Timeline (`/api/services`)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `GET` | `/api/services` | Authenticated | Server-side search (`?search=`), filters (`?vehicleId=&status=&technicianId=&overdue=`), sorting (`?sortBy=scheduledDate\|status\|updatedAt\|createdAt&sortOrder=asc\|desc`), and pagination (`?page=&limit=`). Technicians are automatically scoped to assigned records. |
| `GET` | `/api/services/assigned` | Authenticated | Lists service records assigned to the current user |
| `GET` | `/api/services/export` | Fleet Manager | Downloads complete service history (including archived vehicles) as `text/csv` |
| `POST` | `/api/services` | Fleet Manager | Creates a service record for a non-archived vehicle |
| `GET` | `/api/services/:id` | Authenticated | Service details, assigned technicians, alert, and timeline |
| `PATCH` | `/api/services/:id` | Manager / Assigned Tech | Updates `description` (and `scheduledDate` for managers); rejects assignment edits (`403`) |
| `POST` | `/api/services/:id/transition` | Manager / Assigned Tech | Enforces `DUE → BOOKED` (Manager, requires `scheduledDate` + technician), `BOOKED → IN_SERVICE`, `IN_SERVICE → COMPLETED` (requires `completedOdometer >= currentOdometer`, resets vehicle baselines) |
| `POST` | `/api/services/:id/assignments` | Fleet Manager | Assigns one or more technicians (`{ technicianId }` or `{ technicianIds }`) |
| `DELETE` | `/api/services/:id/assignments/:technicianId` | Fleet Manager | Unassigns a technician |
| `GET` | `/api/services/:id/timeline` | Manager / Assigned Tech | Read-only chronological audit timeline (no edit/delete routes) |
| `POST` | `/api/services/:id/notes` | Manager / Assigned Tech | Appends a `NOTE_ADDED` entry to the immutable timeline |

---

## Overdue Alerts (`/api/alerts`)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `GET` | `/api/alerts/count` | Authenticated | Active overdue alert count for navigation badge |
| `GET` | `/api/alerts` | Authenticated | Lists active overdue alerts (optional `?includeDismissed=true`) |
| `POST` | `/api/alerts/:id/dismiss` | Fleet Manager | Dismisses the alert for its current maintenance cycle only |

---

## Dashboard (`/api/dashboard`)

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `GET` | `/api/dashboard` | Authenticated | Returns `headline` counts (`vehiclesDue`, `vehiclesInService`, `servicesCompletedThisWeek`, `vehiclesOverdue`), `statusBreakdown`, `technicianBreakdown`, and 8-week `weeklyCompletions` series |
