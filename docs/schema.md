# Database Schema

Defined in [schema.prisma](file:///c:/Users/26anm/Desktop/busy-assignment/server/prisma/schema.prisma) and hosted on **Neon PostgreSQL**.

```mermaid
erDiagram
    User ||--o{ TechnicianAssignment : "assigned to"
    ServiceRecord ||--o{ TechnicianAssignment : "has technicians"
    Vehicle ||--o{ ServiceRecord : "tracks"
    ServiceRecord ||--o{ ServiceTimelineEvent : "audits"
    ServiceRecord ||--o| OverdueAlert : "triggers 1:1"
    Vehicle ||--o{ OverdueAlert : "scoped by cycle"
    Vehicle ||--o{ TripLog : "logs"
    Vehicle ||--o{ FuelLog : "refuels"
    Vehicle ||--o{ VehicleInspection : "checked via"
    Vehicle ||--o{ WarrantyRecall : "covered by"
    ServiceRecord ||--o{ ServicePartUsage : "consumes"
    InventoryPart ||--o{ ServicePartUsage : "issued from"
```

---

## Enumerations

| Enum                | Allowed Values                                                                                                                              | Used By                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `UserRole`          | `FLEET_MANAGER`, `TECHNICIAN`                                                                                                               | `User.role`                             |
| `AccountStatus`     | `PENDING`, `APPROVED`, `REJECTED`                                                                                                           | `User.status`                           |
| `ServiceStatus`     | `DUE`, `BOOKED`, `IN_SERVICE`, `COMPLETED`                                                                                                  | `ServiceRecord`, `ServiceTimelineEvent` |
| `TimelineEventType` | `RECORD_CREATED`, `STATUS_CHANGED`, `TECHNICIAN_ASSIGNED`, `TECHNICIAN_UNASSIGNED`, `NOTE_ADDED`, `DESCRIPTION_UPDATED`, `SCHEDULE_UPDATED` | `ServiceTimelineEvent.eventType`        |

---

## Core Tables

### 1. `User`
Stores Fleet Managers and Technicians, including pending approval status and depot details.

| Column            | Type            | Constraints / Default       | Description                                  |
| ----------------- | --------------- | --------------------------- | -------------------------------------------- |
| `id`              | `String`        | PK (`uuid`)                 | Unique user ID                               |
| `name`            | `String`        | Not null                    | Full name                                    |
| `email`           | `String`        | Unique, Not null            | Lowercased login email                       |
| `passwordHash`    | `String`        | Not null                    | `bcryptjs` hash                              |
| `role`            | `UserRole`      | Default `TECHNICIAN`, Index | `FLEET_MANAGER` or `TECHNICIAN`              |
| `status`          | `AccountStatus` | Default `APPROVED`, Index   | `PENDING` on public signup until verified    |
| `approvedAt`      | `DateTime?`     | Nullable                    | Approval timestamp                           |
| `employeeId`      | `String?`       | Nullable                    | Badge / request ID (`EMP-1001`, `REQ-4821`)  |
| `phone`           | `String?`       | Nullable                    | Normalized `+91 XXXXX XXXXX` mobile          |
| `specialty`       | `String?`       | Nullable                    | Trade focus (e.g. `BS6 Diesel & Air Brakes`) |
| `experienceYears` | `Int?`          | Nullable                    | Whole years of experience (`0–50`)           |
| `availability`    | `String?`       | Nullable                    | Current shift state (`On Duty`, `Pending`)   |
| `location`        | `String?`       | Nullable                    | Assigned depot / city                        |
| `createdAt`       | `DateTime`      | Default `now()`             | Row creation timestamp                       |
| `updatedAt`       | `DateTime`      | `@updatedAt`                | Last update timestamp                        |

---

### 2. `Vehicle`
Core fleet asset table: identity, intervals, driver, statutory expiries, OEM warranty, and GPS state.

| Column                   | Type        | Constraints / Default | Description                                     |
| ------------------------ | ----------- | --------------------- | ----------------------------------------------- |
| `id`                     | `String`    | PK (`uuid`)           | Unique vehicle ID                               |
| `registrationNumber`     | `String`    | Unique, Not null      | Uppercase RTO plate (`MH12 AB 4821`)            |
| `make`                   | `String`    | Not null              | Manufacturer (e.g. `Tata Motors`)               |
| `model`                  | `String`    | Not null              | Model name (e.g. `Prima 5530.S`)                |
| `year`                   | `Int?`      | Nullable              | Manufacturing year (`1980–2027`)                |
| `vehicleType`            | `String?`   | Nullable              | Segment (`Heavy Commercial Truck`, `EV MPV`)    |
| `ownerName`              | `String?`   | Nullable              | Operating entity name                           |
| `hubLocation`            | `String?`   | Nullable              | Home hub / workshop location                    |
| `currentOdometer`        | `Int`       | Not null              | Latest monotonic odometer reading (`km`)        |
| `dateIntervalDays`       | `Int`       | Not null              | Calendar trigger interval (`days`)              |
| `mileageInterval`        | `Int`       | Not null              | Distance trigger interval (`km`)                |
| `gracePeriodDays`        | `Int`       | Default `7`           | Grace window after due before alert fires       |
| `lastServiceDate`        | `DateTime?` | Nullable              | Last completed service date (reset baseline)    |
| `lastServiceOdometer`    | `Int?`      | Nullable              | Last completed service `km` (reset baseline)    |
| `assignedDriverName`     | `String?`   | Nullable              | Primary assigned driver                         |
| `assignedDriverPhone`    | `String?`   | Nullable              | `+91` 10-digit driver mobile                    |
| `assignedDriverLicense`  | `String?`   | Nullable              | Commercial driving license number               |
| `insuranceProvider`      | `String?`   | Nullable              | Motor insurance company                         |
| `insurancePolicyNumber`  | `String?`   | Nullable              | Commercial policy reference                     |
| `insuranceExpiryDate`    | `DateTime?` | Nullable              | Motor insurance expiry                          |
| `registrationExpiryDate` | `DateTime?` | Nullable              | RC fitness expiry                               |
| `pucExpiryDate`          | `DateTime?` | Nullable              | Pollution Under Control expiry (`null` for EVs) |
| `warrantyProvider`       | `String?`   | Nullable              | OEM / extended warranty plan                    |
| `warrantyExpiryDate`     | `DateTime?` | Nullable              | Warranty expiration date                        |
| `warrantyExpiryOdometer` | `Int?`      | Nullable              | Warranty mileage cap (`km`)                     |
| `currentLat`             | `Float?`    | Nullable              | Latest GPS latitude                             |
| `currentLng`             | `Float?`    | Nullable              | Latest GPS longitude                            |
| `lastLocationName`       | `String?`   | Nullable              | Latest hub / highway location label             |
| `locationUpdatedAt`      | `DateTime?` | Nullable              | Timestamp of last GPS ping                      |
| `trackingStatus`         | `String?`   | Nullable              | `Moving`, `Idle`, `In Service Bay`, `Parked`    |
| `isArchived`             | `Boolean`   | Default `false`, Idx  | Soft archive hiding from default fleet view     |
| `archivedAt`             | `DateTime?` | Nullable              | Archive timestamp                               |
| `createdAt`              | `DateTime`  | Default `now()`       | Creation timestamp                              |
| `updatedAt`              | `DateTime`  | `@updatedAt`          | Update timestamp                                |

---

### 3. `ServiceRecord`
Service work orders moving strictly through `DUE -> BOOKED -> IN_SERVICE -> COMPLETED`.

| Column              | Type            | Constraints / Default   | Description                             |
| ------------------- | --------------- | ----------------------- | --------------------------------------- |
| `id`                | `String`        | PK (`uuid`)             | Work order ID                           |
| `vehicleId`         | `String`        | FK -> `Vehicle` (Restr) | Target fleet vehicle                    |
| `description`       | `String`        | Not null                | Planned / performed scope of work       |
| `status`            | `ServiceStatus` | Default `DUE`, Indexed  | Lifecycle stage                         |
| `scheduledDate`     | `DateTime?`     | Nullable, Indexed       | Confirmed bay appointment date          |
| `serviceDate`       | `DateTime?`     | Nullable, Indexed       | Effective completion date               |
| `dueSince`          | `DateTime`      | Default `now()`, Idx    | Start date used to compute grace period |
| `completedAt`       | `DateTime?`     | Nullable, Indexed       | Exact sign-off timestamp                |
| `completedOdometer` | `Int?`          | Nullable                | Verified `km` reading when completed    |
| `laborCostInr`      | `Float`         | Default `0`             | Shop bay labor charge (`INR`)           |
| `createdAt`         | `DateTime`      | Default `now()`, Idx    | Creation timestamp                      |
| `updatedAt`         | `DateTime`      | `@updatedAt`, Indexed   | Last update timestamp                   |

---

### 4. `TechnicianAssignment`
Many-to-many join table between service records and technicians.

| Column            | Type       | Constraints / Default                   | Description                       |
| ----------------- | ---------- | --------------------------------------- | --------------------------------- |
| `id`              | `String`   | PK (`uuid`)                             | Assignment row ID                 |
| `serviceRecordId` | `String`   | FK -> `ServiceRecord`                   | Parent service record (`Cascade`) |
| `technicianId`    | `String`   | FK -> `User` (`Cascade`)                | Assigned approved technician      |
| `assignedAt`      | `DateTime` | Default `now()`                         | Timestamp of assignment           |
| *Composite*       | —          | `UNIQUE(serviceRecordId, technicianId)` | Prevents duplicate tech rows      |

---

### 5. `ServiceTimelineEvent` *(Append-Only Audit Log)*
Protected at both API and PostgreSQL (`service_timeline_event_immutable` trigger) levels.

| Column               | Type                | Constraints / Default     | Description                           |
| -------------------- | ------------------- | ------------------------- | ------------------------------------- |
| `id`                 | `String`            | PK (`uuid`)               | Audit event ID                        |
| `serviceRecordId`    | `String`            | FK -> `ServiceRecord`     | Parent work order (`Restrict`)        |
| `actorId`            | `String`            | FK -> `User` (`Restrict`) | User who triggered the event          |
| `eventType`          | `TimelineEventType` | Not null, Indexed         | Action type (`STATUS_CHANGED`, etc.)  |
| `previousStatus`     | `ServiceStatus?`    | Nullable                  | Prior status on transitions           |
| `newStatus`          | `ServiceStatus?`    | Nullable                  | New status on transitions             |
| `targetTechnicianId` | `String?`           | FK -> `User` (`Restrict`) | Target tech on assign/unassign        |
| `note`               | `String?`           | Nullable                  | Optional commentary / transition note |
| `metadata`           | `Json?`             | Nullable                  | Structured diff / odometer metadata   |
| `createdAt`          | `DateTime`          | Default `now()`, Indexed  | Immutable event timestamp             |

---

### 6. `OverdueAlert`
Cycle-scoped alert linked 1:1 to a `ServiceRecord`.

| Column            | Type        | Constraints / Default     | Description                               |
| ----------------- | ----------- | ------------------------- | ----------------------------------------- |
| `id`              | `String`    | PK (`uuid`)               | Alert ID                                  |
| `vehicleId`       | `String`    | FK -> `Vehicle` (Restr)   | Vehicle past grace period                 |
| `serviceRecordId` | `String`    | Unique FK -> `ServiceRec` | Exact cycle service record (`Restrict`)   |
| `cycleNumber`     | `Int`       | Not null                  | Unique `(vehicleId, cycleNumber)` counter |
| `isDismissed`     | `Boolean`   | Default `false`, Indexed  | Silenced for current cycle only           |
| `dismissedAt`     | `DateTime?` | Nullable                  | Dismissal timestamp                       |
| `dismissedById`   | `String?`   | FK -> `User` (`Restrict`) | Fleet Manager who dismissed it            |
| `createdAt`       | `DateTime`  | Default `now()`, Indexed  | Alert trigger timestamp                   |

---

### 7. `RevokedToken`
Denylist storing `jti` identifiers of logged-out JWT sessions.

| Column      | Type       | Constraints / Default | Description                 |
| ----------- | ---------- | --------------------- | --------------------------- |
| `id`        | `String`   | PK (`uuid`)           | Row ID                      |
| `jti`       | `String`   | Unique, Not null      | JWT unique token ID         |
| `expiresAt` | `DateTime` | Not null, Indexed     | Token expiration timestamp  |
| `revokedAt` | `DateTime` | Default `now()`       | Logout revocation timestamp |

---

## Stretch Feature Tables

### 8. `TripLog`
Logs completed driver routes and distance covered.

| Column          | Type       | Constraints / Default    | Description                       |
| --------------- | ---------- | ------------------------ | --------------------------------- |
| `id`            | `String`   | PK (`uuid`)              | Trip ID                           |
| `vehicleId`     | `String`   | FK -> `Vehicle` (Restr)  | Vehicle driven                    |
| `driverName`    | `String`   | Not null, Indexed        | Driver full name                  |
| `driverPhone`   | `String?`  | Nullable                 | Optional `+91` 10-digit phone     |
| `origin`        | `String`   | Not null                 | Starting hub / city               |
| `destination`   | `String`   | Not null                 | Ending hub / city                 |
| `startOdometer` | `Int`      | Not null                 | Starting `km`                     |
| `endOdometer`   | `Int`      | Not null                 | Ending `km` (`> startOdometer`)   |
| `distanceKm`    | `Int`      | Not null                 | Stored trip delta (`end - start`) |
| `tripDate`      | `DateTime` | Default `now()`, Indexed | Trip date                         |
| `notes`         | `String?`  | Nullable                 | Optional route notes              |
| `loggedById`    | `String?`  | FK -> `User` (`SetNull`) | Reporting user                    |
| `createdAt`     | `DateTime` | Default `now()`          | Row creation timestamp            |

### 9. `FuelLog`
Fuel purchase ledger supporting efficiency (`km/L`, `₹/km`) calculation.

| Column        | Type       | Constraints / Default    | Description                              |
| ------------- | ---------- | ------------------------ | ---------------------------------------- |
| `id`          | `String`   | PK (`uuid`)              | Fuel entry ID                            |
| `vehicleId`   | `String`   | FK -> `Vehicle` (Restr)  | Refueled vehicle                         |
| `fillDate`    | `DateTime` | Default `now()`, Idx     | Refueling timestamp                      |
| `odometer`    | `Int`      | Not null                 | Vehicle `km` at fuel pump (`[veh, odo]`) |
| `litres`      | `Float`    | Not null                 | Fuel volume (`L` or `kWh`)               |
| `costInr`     | `Float`    | Not null                 | Total bill (`INR`)                       |
| `fuelType`    | `String`   | Default `"Diesel"`       | `Diesel`, `Petrol`, `CNG`, `EV kWh`      |
| `stationName` | `String?`  | Nullable                 | Pump / charging station                  |
| `fullTank`    | `Boolean`  | Default `true`           | Used to anchor `km/L` segment windows    |
| `loggedById`  | `String?`  | FK -> `User` (`SetNull`) | Reporting user                           |
| `createdAt`   | `DateTime` | Default `now()`          | Row creation timestamp                   |

### 10. `InventoryPart`
OEM spare parts catalog with automatic low-stock threshold alerts.

| Column         | Type       | Constraints / Default | Description                         |
| -------------- | ---------- | --------------------- | ----------------------------------- |
| `id`           | `String`   | PK (`uuid`)           | Part ID                             |
| `sku`          | `String`   | Unique, Not null      | OEM part code (e.g. `PRT-TATA-OIL`) |
| `name`         | `String`   | Not null              | Part title                          |
| `category`     | `String`   | Not null, Indexed     | Category (`Braking`, `Lubricants`)  |
| `stockQty`     | `Int`      | Not null              | Current available quantity          |
| `reorderLevel` | `Int`      | Default `5`           | Low-stock warning threshold         |
| `unitCostInr`  | `Float`    | Not null              | Unit price (`INR`)                  |
| `supplier`     | `String?`  | Nullable              | Vendor / OEM supplier               |
| `createdAt`    | `DateTime` | Default `now()`       | Creation timestamp                  |
| `updatedAt`    | `DateTime` | `@updatedAt`          | Update timestamp                    |

### 11. `ServicePartUsage`
Parts consumed on a `ServiceRecord` (atomically deducted from `InventoryPart.stockQty`).

| Column            | Type       | Constraints / Default    | Description                              |
| ----------------- | ---------- | ------------------------ | ---------------------------------------- |
| `id`              | `String`   | PK (`uuid`)              | Usage ID                                 |
| `serviceRecordId` | `String`   | FK -> `ServiceRecord`    | Parent bay job (`Cascade`)               |
| `partId`          | `String`   | FK -> `InventoryPart`    | Part consumed (`Restrict`)               |
| `quantity`        | `Int`      | Not null                 | Units fitted                             |
| `unitCostInr`     | `Float`    | Not null                 | Snapshotted unit price at time of use    |
| `addedById`       | `String?`  | FK -> `User` (`SetNull`) | Technician/manager who logged part usage |
| `createdAt`       | `DateTime` | Default `now()`          | Usage timestamp                          |

### 12. `VehicleInspection`
Structured safety & preventive inspection checklists (`PRE_TRIP`, `BAY_CHECKIN`, `POST_SERVICE`).

| Column            | Type       | Constraints / Default        | Description                                  |
| ----------------- | ---------- | ---------------------------- | -------------------------------------------- |
| `id`              | `String`   | PK (`uuid`)                  | Inspection ID                                |
| `vehicleId`       | `String`   | FK -> `Vehicle` (`Restrict`) | Inspected vehicle                            |
| `serviceRecordId` | `String?`  | FK -> `ServiceRecord?`       | Optional linked service record (`SetNull`)   |
| `inspectorId`     | `String`   | FK -> `User` (`Restrict`)    | Technician/manager performing check          |
| `inspectionType`  | `String`   | Default `"PRE_TRIP"`         | Check type                                   |
| `overallStatus`   | `String`   | Not null, Indexed            | Computed `PASS`, `PASS_WITH_NOTES`, `FAIL`   |
| `odometer`        | `Int`      | Not null                     | Reading (`km`) during check                  |
| `items`           | `Json`     | Not null                     | Checklist items array with per-item statuses |
| `notes`           | `String?`  | Nullable                     | Summary observations                         |
| `inspectedAt`     | `DateTime` | Default `now()`              | Inspection timestamp                         |
| `createdAt`       | `DateTime` | Default `now()`              | Row creation timestamp                       |

### 13. `WarrantyRecall`
Manufacturer recall campaigns and OEM extended warranty claims per unit.

| Column            | Type        | Constraints / Default        | Description                                  |
| ----------------- | ----------- | ---------------------------- | -------------------------------------------- |
| `id`              | `String`    | PK (`uuid`)                  | Record ID                                    |
| `vehicleId`       | `String`    | FK -> `Vehicle` (`Restrict`) | Covered vehicle                              |
| `recordType`      | `String`    | Default `"WARRANTY_CLAIM"`   | `WARRANTY_CLAIM` or `MANUFACTURER_RECALL`    |
| `title`           | `String`    | Not null                     | Campaign or claim title                      |
| `referenceNumber` | `String`    | Not null                     | OEM bulletin or claim ID                     |
| `status`          | `String`    | Default `"OPEN"`             | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `EXPIRED` |
| `expiresAt`       | `DateTime?` | Nullable                     | Coverage / campaign deadline                 |
| `odometerLimit`   | `Int?`      | Nullable                     | Coverage mileage limit (`km`)                |
| `coverageNotes`   | `String?`   | Nullable                     | Coverage details                             |
| `resolvedAt`      | `DateTime?` | Nullable                     | Closure timestamp                            |
| `createdAt`       | `DateTime`  | Default `now()`              | Creation timestamp                           |

---

## Relationships Summary

| Relation                                  | Cardinality  | Mechanism / Key                           | Delete Rule & Reason                             |
| ----------------------------------------- | ------------ | ----------------------------------------- | ------------------------------------------------ |
| `Vehicle` -> `ServiceRecord`              | One-to-many  | `ServiceRecord.vehicleId`                 | `Restrict` — blocks wiping maintenance history   |
| `ServiceRecord` <-> `Technician`          | Many-to-many | `TechnicianAssignment` join table         | `Cascade` on join row only                       |
| `ServiceRecord` <-> `InventoryPart`       | Many-to-many | `ServicePartUsage` join table             | `Cascade` from record / `Restrict` from part     |
| `ServiceRecord` <-> `OverdueAlert`        | One-to-one   | `OverdueAlert.serviceRecordId` (`Unique`) | `Restrict` — one alert per overdue service cycle |
| `ServiceRecord` -> `ServiceTimelineEvent` | One-to-many  | `ServiceTimelineEvent.serviceRecordId`    | `Restrict` + SQL trigger — permanent audit trail |

---

## Constraints: Database vs Application Code

| Rule / Invariant                                                                     | Enforced By                | Why Here?                                                           |
| ------------------------------------------------------------------------------------ | -------------------------- | ------------------------------------------------------------------- |
| Uniqueness (`email`, `registrationNumber`, `sku`, `jti`, `(vehicleId, cycleNumber)`) | PostgreSQL (`UNIQUE`)      | Safe under concurrent writes                                        |
| Append-only `ServiceTimelineEvent`                                                   | PostgreSQL Trigger + API   | Prevents even accidental SQL `UPDATE`/`DELETE` mutations            |
| Preserve history on parent delete                                                    | PostgreSQL (`Restrict`)    | Surfaces clean `409 Conflict` instead of cascading history loss     |
| State transitions (`DUE -> BOOKED -> IN_SERVICE -> COMPLETED`)                       | App (`services.service`)   | Cross-table checks (`scheduledDate`, tech count) return clear `400` |
| Monotonic odometer, `+91` 10-digit phone, strong password                            | App (Zod + services)       | Returns per-field `VALIDATION_ERROR` details cleanly to UI          |
| Manager vs Technician scope + `APPROVED` login gate                                  | App (`auth.js`, `rbac.js`) | Driven by session JWT claims and record assignments                 |

---

## Deliberate Denormalisation

- **`ServicePartUsage.unitCostInr`:** Copies part cost at usage time so future supplier price hikes never distort closed work-order TCO reports.
- **`TripLog.distanceKm`:** Persists `endOdometer - startOdometer` directly for fast `SUM(distanceKm)` queries in `₹/km` cost reports.
- **Current driver, expiry dates & GPS fields on `Vehicle`:** Avoids multi-table joins across `/vehicles`, `/renewals`, `/locations`, and `/drivers`.

---

## What Breaks First at 100x Scale?

1. **In-memory JS aggregation (`getCostReport` & `evaluateFleetMaintenance`):** Loading all active vehicles with nested `fuelLogs`, `serviceRecords`, and `partUsages` into Node memory degrades at ~5,000+ vehicles; needs SQL `DATE_TRUNC` grouping and chunked cursor batches.
2. **Unbounded nested arrays on `GET /api/vehicles/:id`:** Fetching complete trip, fuel, inspection, and service histories without `take` pagination would slow high-mileage asset pages.
3. **`RevokedToken` table growth:** Requires a periodic cleanup query removing expired JWT entries (`expiresAt < NOW()`).
