# AI Prompts Log

Prompts used sequentially across the build, including one failed generation and how it was corrected.

## Overview

| #   | Goal                                     | Result | Key Fix Applied                                                   |
| -   | ---------------------------------------  | ------ | ----------------------------------------------------------------- |
| 1   | Core schema, RBAC & SQL audit trigger    | Passed | Replaced `deleteMany()` with `TRUNCATE ... CASCADE` in `seed.js`  |
| 2   | Reference UI, calendars, graphs, theme   | Passed | Moved collapse toggle to header; cut dead `Inspect Fleet` button  |
| 3   | Landing page & Neon cold-start timeout   | Passed | Added timeout error matchers + `15s` pool connect timeout         |
| 4   | Three.js 3D vehicle showcase             | Failed | Rewrote broken fallback box into clean frameless WebGL truck      |
| 5   | Indian fleet data & first 4 stretch tabs | Passed | Forced checklist `FAIL` escalation + atomic part stock return     |
| 6   | Fleet Hub, wide home & pending signup    | Passed | Explicit `role` `.refine` error + aligned seed status enums       |
| 7   | Strict `+91` 10-digit & field validation | Passed | Stripped redundant `"10 digits (+91 fixed)"` helper hints         |

---

## 1. Core Schema, RBAC & Immutable Timeline

### Prompt
Set up the Express + Prisma backend on Neon PostgreSQL. Create `User`, `Vehicle`, `ServiceRecord`, `TechnicianAssignment`, `ServiceTimelineEvent`, `OverdueAlert`, and `RevokedToken` with strict manager vs technician RBAC and a Postgres trigger blocking updates/deletes on the audit timeline.

### What Came Back
Prisma schema, Express 5 modular routes, Zod validation middleware, JWT cookie + Bearer token handling, custom SQL migration installing `service_timeline_event_immutable`, and Sprint 3–5 tests.

### What Needed Fixing
Because the trigger blocks per-row `DELETE` on `ServiceTimelineEvent`, running `seed.js` with `deleteMany()` threw a trigger violation. Updated cleanup in `seed.js` to run `TRUNCATE TABLE ... RESTART IDENTITY CASCADE`.

---

## 2. UI Alignment, Calendars, Graphs & Monochrome Dark Mode

### Prompt
Finish the frontend matching the reference screenshots. Use a clean calendar library for date pickers, label all charts with real values, keep light/dark mode plus mobile bottom nav, and replace neon blue dark-mode colors with white-on-black / slate styling.

### What Came Back
High-contrast stone/zinc palettes (`#13342e` slate-green light buttons, crisp zinc dark mode), `DatePickerField` (`react-day-picker`), properly labeled Recharts graphs, and responsive mobile bottom navigation.

### What Needed Fixing
The sidebar collapse button sat at the bottom of the menu so taller pages forced scrolling just to collapse it. Moved the collapse chevron to the sidebar header and removed an unused `Inspect Fleet` button.

---

## 3. Landing Page & Neon Cold-Start Timeouts

### Prompt
Build a classy landing page at `/` using Three.js and Framer Motion leading to login/signup, and fix intermittent `Can't reach database server` errors in `dashboard.service.js` that went away after switching tabs.

### What Came Back
Added `LandingPage.jsx`, protected app routing, logout redirecting straight back to `/`, and a retry wrapper (`withDatabaseRetry`) around Prisma model queries.

### What Needed Fixing
Neon cold starts occasionally raised `Connection terminated due to connection timeout` strings instead of `P1001`, and `connectionTimeoutMillis: 8000` was tight. Bumped pool connect timeout to `15000ms`, broadened transient error matching, and added a 14-minute keep-alive ping for Render.

---

## 4. Three.js 3D Vehicle Showcase *(Failed First Pass)*

### Prompt
Replace the Live Telemetry widget with a smooth Three.js 3D commercial vehicle animation on the home and dashboard pages, with realistic lighting and shadows.

### What Came Back
The initial component rendered a heavy bordered card showing a fallback truck icon box (`WEBGL PREVIEW UNAVAILABLE` styling) and cluttered status badges at the bottom with no working 3D animation.

### What Needed Fixing
Rewrote `VehicleShowcase3D.jsx` with a clean antialiased `THREE.WebGLRenderer` truck scene, tone mapping, directional/ambient shadows, wheel rotation, damped pointer-parallax camera orbit, resize observer, and stripped out all outer card borders and bottom caption text.

---

## 5. Indian Fleet Data & Core Stretch Modules

### Prompt
Repopulate dummy users and vehicles with realistic Indian commercial fleet details (Tata, Mahindra, Maruti Suzuki, Hyundai, Toyota, Kia; Indian RTO plates) and add driver trip logs, fuel efficiency tracking, spare parts inventory linked to service records, and inspection checklists.

### What Came Back
Added `TripLog`, `FuelLog`, `InventoryPart`, `ServicePartUsage`, and `VehicleInspection` models, transactional stock deduction, `km/L` & `₹/km` calculations, and three pages (`Trips & Fuel`, `Parts`, `Checklists`).

### What Needed Fixing
Ensured any inspection containing a `FAIL` item escalates `overallStatus` to `FAIL` automatically server-side, and deleting a part usage before completion atomically restores `InventoryPart.stockQty`.

---

## 6. Fleet Hub, Wide Landing & Manager Approval Gate

### Prompt
Implement renewals, TCO cost reporting, driver assignment, GPS tracking, and warranty/recalls. Fill the empty left/right gutters on the home page, restrict signup to technicians verified by the single Fleet Manager, and cleanly repopulate Neon.

### What Came Back
Built `FleetHubPage` (`/fleet-hub` with 5 tabs, stacked monthly INR chart, and SVG India corridor map), widened landing grids to `max-w-[1440px]`, locked `/signup` to `TECHNICIAN` (`PENDING`), and added **Pending Technician Verifications** on `/dashboard`.

### What Needed Fixing
Two bugs turned up in tests: Zod silently stripped `role: "FLEET_MANAGER"` instead of rejecting `400`, so added an explicit `.refine()` rule; and `seed.js` initially used `MOVING` / `RECALL` instead of `Moving` / `MANUFACTURER_RECALL`, breaking summary counts until matched cleanly.

---

## 7. Strict `+91` 10-Digit Mobile & Field Validations

### Prompt
Fix signup validation so mobile number accepts only 10 digits with country code fixed at `+91`, and check validation across all other form inputs.

### What Came Back
Added `IndianPhoneField` (locked `+91` prefix + numeric 10-digit input) across Signup, Driver Assignment, and Log Trip, backed by `validators.js` (`normalizeIndianMobile`, name regex, strong password rule, registration check, and odometer bounds).

### What Needed Fixing
Removed redundant `"10 digits (+91 fixed)"` helper hints under the phone inputs since the locked `+91` badge already made it self-explanatory.
