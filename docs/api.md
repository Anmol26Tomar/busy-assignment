# Fleet Maintenance REST API

- **Base URL:** `http://localhost:4000/api` *(or `<deployed-render-url>/api`)*
- **Authentication:** `Authorization: Bearer <jwt>` **or** `HttpOnly` `fleet_token` cookie. Accounts with `status !== "APPROVED"` receive `403 Forbidden`.

```json
// Success envelope
{ "success": true, "message": "...", "data": {}, "meta": { "total": 0, "page": 1, "limit": 20, "totalPages": 1 } }

// Error envelope
{ "success": false, "error": { "code": "BAD_REQUEST | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | VALIDATION_ERROR", "message": "...", "details": [] } }
```

---

## 1. Health & Maintenance Evaluation

| Method | Path                        | Access        | Description                                          |
| ------ | --------------------------- | ------------- | ---------------------------------------------------- |
| `GET`  | `/api/health`               | Public        | Checks API + Neon DB (`SELECT 1`); pinged every 14m  |
| `POST` | `/api/maintenance/evaluate` | Fleet Manager | Scans active vehicles for due/overdue service cycles |

---

## 2. Authentication & Technician Verification (`/api/auth`)

| Method | Path                            | Access        | Description                                                   |
| ------ | ------------------------------- | ------------- | ------------------------------------------------------------- |
| `POST` | `/api/auth/signup`              | Public        | Technician-only pending signup (`+91` 10-digit phone, no JWT) |
| `POST` | `/api/auth/login`               | Public        | Login for `APPROVED` users (`403` if `PENDING` / `REJECTED`)  |
| `POST` | `/api/auth/register`            | Fleet Manager | Direct creation of approved manager or technician             |
| `POST` | `/api/auth/logout`              | Authenticated | Revokes JWT `jti` in `RevokedToken` and clears cookie         |
| `GET`  | `/api/auth/me`                  | Authenticated | Current authenticated user profile                            |
| `GET`  | `/api/auth/users`               | Fleet Manager | Lists users (`?role=`, `?status=`, defaults to `APPROVED`)    |
| `GET`  | `/api/auth/pending-technicians` | Fleet Manager | Lists technician signups awaiting manager verification        |
| `POST` | `/api/auth/users/:id/approve`   | Fleet Manager | Approves pending technician (`status -> APPROVED`)            |
| `POST` | `/api/auth/users/:id/reject`    | Fleet Manager | Declines pending technician (`status -> REJECTED`)            |

---

## 3. Vehicles & CSV Odometer Import (`/api/vehicles`)

| Method   | Path                            | Access        | Description                                                     |
| -------- | ------------------------------- | ------------- | --------------------------------------------------------------- |
| `GET`    | `/api/vehicles`                 | Authenticated | Paginated fleet (`?archived=`, `?search=`, `?page=`, `?limit=`) |
| `POST`   | `/api/vehicles`                 | Fleet Manager | Registers vehicle with intervals and baseline reading           |
| `POST`   | `/api/vehicles/odometer-import` | Fleet Manager | Bulk CSV odometer import returning per-row diagnostics          |
| `GET`    | `/api/vehicles/:id`             | Authenticated | Vehicle profile, history, trips/fuel/inspections, warranties    |
| `GET`    | `/api/vehicles/:id/services`    | Authenticated | Paginated service history for one vehicle                       |
| `PATCH`  | `/api/vehicles/:id`             | Fleet Manager | Edits metadata, intervals, or odometer (rejects lower `km`)     |
| `POST`   | `/api/vehicles/:id/archive`     | Fleet Manager | Archives vehicle while preserving historical records            |
| `POST`   | `/api/vehicles/:id/restore`     | Fleet Manager | Restores an archived vehicle                                    |
| `DELETE` | `/api/vehicles/:id`             | Fleet Manager | Rejects (`409`) when linked services or alerts exist            |

---

## 4. Service Records, Lifecycle, Parts & Audit Timeline (`/api/services`)

| Method   | Path                                          | Access                  | Description                                                  |
| -------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------ |
| `GET`    | `/api/services`                               | Authenticated           | Server-side search, filters, sorting & pagination            |
| `GET`    | `/api/services/assigned`                      | Authenticated           | Service records assigned to current user                     |
| `GET`    | `/api/services/export`                        | Fleet Manager           | Downloads complete service history CSV (includes archived)   |
| `POST`   | `/api/services`                               | Fleet Manager           | Creates a service record for an active vehicle               |
| `GET`    | `/api/services/:id`                           | Authenticated           | Record detail, assigned techs, costs, inspections, timeline  |
| `PATCH`  | `/api/services/:id`                           | Manager / Assigned Tech | Updates `description`, `laborCostInr` (`scheduledDate`: mgr) |
| `POST`   | `/api/services/:id/transition`                | Manager / Assigned Tech | Enforces `DUE -> BOOKED -> IN_SERVICE -> COMPLETED`          |
| `POST`   | `/api/services/:id/assignments`               | Fleet Manager           | Assigns one or more approved technicians                     |
| `DELETE` | `/api/services/:id/assignments/:technicianId` | Fleet Manager           | Unassigns a technician                                       |
| `GET`    | `/api/services/:id/timeline`                  | Manager / Assigned Tech | Chronological read-only audit timeline (no write/delete)     |
| `POST`   | `/api/services/:id/notes`                     | Manager / Assigned Tech | Appends `NOTE_ADDED` entry to timeline                       |
| `POST`   | `/api/services/:id/parts`                     | Manager / Assigned Tech | Deducts stock from `InventoryPart` and links part usage      |
| `DELETE` | `/api/services/:id/parts/:usageId`            | Manager / Assigned Tech | Removes usage on non-completed job & restores stock          |

---

## 5. Overdue Alerts & Dashboard

| Method | Path                      | Access        | Description                                              |
| ------ | ------------------------- | ------------- | -------------------------------------------------------- |
| `GET`  | `/api/alerts/count`       | Authenticated | Active un-dismissed overdue count for nav badge          |
| `GET`  | `/api/alerts`             | Authenticated | Lists active overdue alerts (`?includeDismissed=true`)   |
| `POST` | `/api/alerts/:id/dismiss` | Fleet Manager | Dismisses alert for its current cycle only               |
| `GET`  | `/api/dashboard`          | Authenticated | Headline KPIs, status/tech breakdowns, 8-week bar series |

---

## 6. Operations & Fleet Hub

| Method   | Path                                         | Access        | Description                                                      |
| -------- | -------------------------------------------- | ------------- | ---------------------------------------------------------------- |
| `GET`    | `/api/trips`                                 | Authenticated | Lists logged driver trips with distance & odometer deltas        |
| `POST`   | `/api/trips`                                 | Authenticated | Logs driver trip (`endOdometer > startOdometer`, `+91` opt)      |
| `DELETE` | `/api/trips/:id`                             | Fleet Manager | Deletes an erroneous trip entry                                  |
| `GET`    | `/api/fuel`                                  | Authenticated | Lists fuel fill-ups and computes `km/L` + `₹/km`                 |
| `POST`   | `/api/fuel`                                  | Authenticated | Logs fuel purchase against a vehicle                             |
| `DELETE` | `/api/fuel/:id`                              | Fleet Manager | Deletes a fuel entry                                             |
| `GET`    | `/api/parts`                                 | Authenticated | Lists spare parts inventory + low-stock flags                    |
| `POST`   | `/api/parts`                                 | Fleet Manager | Adds a new OEM part SKU                                          |
| `PATCH`  | `/api/parts/:id/restock`                     | Fleet Manager | Adds stock quantity and updates cost/reorder thresholds          |
| `GET`    | `/api/inspections`                           | Authenticated | Lists safety & bay inspection checklists                         |
| `POST`   | `/api/inspections`                           | Authenticated | Submits structured checklist (`PASS`, `NEEDS_ATTENTION`, `FAIL`) |
| `GET`    | `/api/fleet-ops/renewals`                    | Authenticated | Computes Insurance, RC & PUC expiry statuses                     |
| `PATCH`  | `/api/fleet-ops/vehicles/:id/compliance`     | Fleet Manager | Updates insurance, RC, PUC & warranty dates                      |
| `PATCH`  | `/api/fleet-ops/vehicles/:id/driver`         | Fleet Manager | Assigns or clears primary driver (`+91` 10-digit phone)          |
| `GET`    | `/api/fleet-ops/locations`                   | Authenticated | Lists vehicle GPS coordinates & movement state counts            |
| `POST`   | `/api/fleet-ops/vehicles/:id/location`       | Authenticated | Records GPS ping (`lat`, `lng`, label, `trackingStatus`)         |
| `GET`    | `/api/fleet-ops/costs`                       | Authenticated | Monthly Fuel + Labor + Parts INR trends & TCO per km             |
| `GET`    | `/api/fleet-ops/warranty-recalls`            | Authenticated | Lists OEM warranties, recalls & claims                           |
| `POST`   | `/api/fleet-ops/warranty-recalls`            | Fleet Manager | Logs a new recall campaign or warranty claim                     |
| `PATCH`  | `/api/fleet-ops/warranty-recalls/:id/status` | Fleet Manager | Updates recall/claim status (`OPEN`, `IN_PROGRESS`, `RESOLVED`)  |
