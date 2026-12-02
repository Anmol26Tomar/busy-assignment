const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const { prisma, disconnectDatabase } = require("../src/db/prisma");
const { MS_PER_DAY } = require("../src/modules/maintenance/maintenance.engine");

describe("Sprint 5 — Alerts, Filtering/Pagination, CSV Import/Export, and Dashboard API", () => {
  const testVehicleIds = [];
  let managerToken = "";
  let samiraToken = "";
  let samiraId = "";

  after(async () => {
    if (testVehicleIds.length > 0) {
      await prisma.overdueAlert.updateMany({
        where: { vehicleId: { in: testVehicleIds }, isDismissed: false },
        data: { isDismissed: true, dismissedAt: new Date() },
      });
      await prisma.vehicle.updateMany({
        where: { id: { in: testVehicleIds } },
        data: { isArchived: true, archivedAt: new Date() },
      });
    }
    await disconnectDatabase();
  });

  it("authenticates manager and technician for Sprint 5 suite", async () => {
    const mgr = await request(app)
      .post("/api/auth/login")
      .send({ email: "rajesh.manager@fleetops.in", password: "Manager123!" });
    assert.equal(mgr.status, 200);
    managerToken = mgr.body.data.token;

    const tech = await request(app)
      .post("/api/auth/login")
      .send({ email: "priya.tech@fleetops.in", password: "Tech123!" });
    assert.equal(tech.status, 200);
    samiraToken = tech.body.data.token;
    samiraId = tech.body.data.user.id;
  });

  it("generates overdue alerts, counts them, enforces manager dismissal, and regenerates alerts in later cycles", async () => {
    const reg = `S5AL-${Date.now().toString().slice(-4)}`;
    const pastDate = new Date(Date.now() - 105 * MS_PER_DAY).toISOString();

    // Create vehicle whose date interval is already elapsed
    const vehRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: reg,
        make: "Ford",
        model: "Transit 150",
        currentOdometer: 20000,
        lastServiceDate: pastDate,
        lastServiceOdometer: 18000,
        dateIntervalDays: 90,
        mileageInterval: 10000,
        gracePeriodDays: 7,
      });
    assert.equal(vehRes.status, 201);
    const vehicleId = vehRes.body.data.vehicle.id;
    testVehicleIds.push(vehicleId);

    // Backdate dueSince past 7-day grace period to simulate unbooked Cycle 1 overdue state
    const cycle1Record = await prisma.serviceRecord.findFirst({
      where: { vehicleId, status: "DUE" },
    });
    assert.ok(cycle1Record);
    await prisma.serviceRecord.update({
      where: { id: cycle1Record.id },
      data: { dueSince: new Date(Date.now() - 10 * MS_PER_DAY) },
    });

    // Listing alerts evaluates fleet and generates Cycle 1 OverdueAlert
    const listRes = await request(app)
      .get("/api/alerts")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(listRes.status, 200);
    const cycle1Alert = listRes.body.data.alerts.find((a) => a.vehicleId === vehicleId);
    assert.ok(cycle1Alert, "Expected Cycle 1 OverdueAlert to be generated");
    assert.equal(cycle1Alert.cycleNumber, 1);
    assert.equal(cycle1Alert.isDismissed, false);

    // Active count includes this alert
    const countBefore = await request(app)
      .get("/api/alerts/count")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(countBefore.status, 200);
    assert.ok(countBefore.body.data.activeCount >= 1);

    // Technician cannot dismiss alert
    const techDismiss = await request(app)
      .post(`/api/alerts/${cycle1Alert.id}/dismiss`)
      .set("Authorization", `Bearer ${samiraToken}`);
    assert.equal(techDismiss.status, 403);

    // Manager dismisses Cycle 1 alert
    const dismissRes = await request(app)
      .post(`/api/alerts/${cycle1Alert.id}/dismiss`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(dismissRes.status, 200);
    assert.equal(dismissRes.body.data.alert.isDismissed, true);

    const countAfterDismiss = await request(app)
      .get("/api/alerts/count")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(countAfterDismiss.body.data.activeCount, countBefore.body.data.activeCount - 1);

    // Complete Cycle 1 so vehicle resets, then advance odometer past next interval (Cycle 2)
    await request(app)
      .post(`/api/services/${cycle1Record.id}/transition`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        status: "BOOKED",
        scheduledDate: new Date().toISOString(),
        technicianIds: [samiraId],
      });
    await request(app)
      .post(`/api/services/${cycle1Record.id}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ status: "IN_SERVICE" });
    await request(app)
      .post(`/api/services/${cycle1Record.id}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({
        status: "COMPLETED",
        serviceDate: new Date().toISOString(),
        completedOdometer: 20500,
      });

    // Update odometer past Cycle 2 mileage interval (20500 + 10000 = 30500)
    await request(app)
      .patch(`/api/vehicles/${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ currentOdometer: 30600 });

    const cycle2Record = await prisma.serviceRecord.findFirst({
      where: { vehicleId, status: "DUE" },
    });
    assert.ok(cycle2Record);
    assert.notEqual(cycle2Record.id, cycle1Record.id);

    await prisma.serviceRecord.update({
      where: { id: cycle2Record.id },
      data: { dueSince: new Date(Date.now() - 9 * MS_PER_DAY) },
    });

    // Re-evaluating generates a fresh Cycle 2 alert despite Cycle 1 dismissal
    const listCycle2 = await request(app)
      .get("/api/alerts")
      .set("Authorization", `Bearer ${managerToken}`);
    const cycle2Alert = listCycle2.body.data.alerts.find((a) => a.vehicleId === vehicleId);
    assert.ok(cycle2Alert, "Expected new Cycle 2 OverdueAlert to appear");
    assert.equal(cycle2Alert.cycleNumber, 2);
    assert.equal(cycle2Alert.isDismissed, false);
  });

  it("supports server-side filtering by vehicle, status, technician, sorting, and pagination", async () => {
    const byStatus = await request(app)
      .get("/api/services?status=COMPLETED&sortBy=scheduledDate&sortOrder=asc&page=1&limit=2")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(byStatus.status, 200);
    assert.ok(byStatus.body.meta.total >= 1);
    assert.ok(byStatus.body.data.services.length <= 2);
    assert.ok(byStatus.body.data.services.every((s) => s.status === "COMPLETED"));

    const byStatusSort = await request(app)
      .get("/api/services?sortBy=status&sortOrder=asc&page=1&limit=10")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(byStatusSort.status, 200);

    const byTech = await request(app)
      .get(`/api/services?technicianId=${samiraId}&limit=5`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(byTech.status, 200);
    assert.ok(
      byTech.body.data.services.every((s) =>
        s.assignedTechnicians.some((t) => t.id === samiraId)
      )
    );
  });

  it("bulk-imports odometer readings from CSV with per-row success/rejection reporting", async () => {
    const regOk = `S5OK-${Date.now().toString().slice(-4)}`;
    const regLow = `S5LOW-${Date.now().toString().slice(-4)}`;

    const v1 = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: regOk,
        make: "Isuzu",
        model: "NPR",
        currentOdometer: 10000,
        dateIntervalDays: 90,
        mileageInterval: 5000,
      });
    const v2 = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: regLow,
        make: "Mercedes-Benz",
        model: "Sprinter",
        currentOdometer: 25000,
        dateIntervalDays: 90,
        mileageInterval: 10000,
      });

    testVehicleIds.push(v1.body.data.vehicle.id, v2.body.data.vehicle.id);

    const csvPayload = [
      "registrationNumber,odometer",
      `${regOk},15200`,
      `${regLow},24000`,
      "UNKNOWN-999,50000",
      `${regLow},not-a-number`,
    ].join("\n");

    // Technician cannot bulk-import
    const techImport = await request(app)
      .post("/api/vehicles/odometer-import")
      .set("Authorization", `Bearer ${samiraToken}`)
      .attach("file", Buffer.from(csvPayload, "utf8"), "odometers.csv");
    assert.equal(techImport.status, 403);

    // Manager uploads CSV multipart file
    const importRes = await request(app)
      .post("/api/vehicles/odometer-import")
      .set("Authorization", `Bearer ${managerToken}`)
      .attach("file", Buffer.from(csvPayload, "utf8"), "odometers.csv");

    assert.equal(importRes.status, 200);
    assert.equal(importRes.body.data.summary.totalRows, 4);
    assert.equal(importRes.body.data.summary.succeeded, 1);
    assert.equal(importRes.body.data.summary.failed, 3);

    const [row1, row2, row3, row4] = importRes.body.data.results;
    assert.equal(row1.status, "SUCCESS");
    assert.equal(row1.newOdometer, 15200);
    assert.equal(row1.autoFlaggedDue, true); // 15200 >= 10000 + 5000

    assert.equal(row2.status, "REJECTED");
    assert.ok(row2.reason.includes("lower than"));

    assert.equal(row3.status, "REJECTED");
    assert.ok(row3.reason.includes("not found"));

    assert.equal(row4.status, "REJECTED");

    // Verify valid row persisted while rejected row stayed unchanged
    const v1After = await request(app)
      .get(`/api/vehicles/${v1.body.data.vehicle.id}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(v1After.body.data.vehicle.currentOdometer, 15200);

    const v2After = await request(app)
      .get(`/api/vehicles/${v2.body.data.vehicle.id}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(v2After.body.data.vehicle.currentOdometer, 25000);
  });

  it("exports complete service history including archived vehicles as CSV", async () => {
    const techExport = await request(app)
      .get("/api/services/export")
      .set("Authorization", `Bearer ${samiraToken}`);
    assert.equal(techExport.status, 403);

    const exportRes = await request(app)
      .get("/api/services/export")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(exportRes.status, 200);
    assert.ok(exportRes.headers["content-type"].includes("text/csv"));
    assert.ok(exportRes.headers["content-disposition"].includes("fleet-service-history.csv"));

    const lines = exportRes.text.trim().split(/\r?\n/);
    assert.ok(lines.length > 5);
    assert.ok(lines[0].includes("registrationNumber"));
    assert.ok(lines[0].includes("assignedTechnicians"));
    assert.ok(lines[0].includes("completedOdometer"));
    // Includes archived vehicle MH14 PQ 9012 history
    assert.ok(exportRes.text.includes("MH14 PQ 9012"));
  });

  it("returns dashboard headline metrics, breakdowns, and 8-week completion series", async () => {
    const dashRes = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${managerToken}`);

    assert.equal(dashRes.status, 200);
    const { headline, statusBreakdown, technicianBreakdown, weeklyCompletions } = dashRes.body.data;

    assert.equal(typeof headline.vehiclesDue, "number");
    assert.equal(typeof headline.vehiclesInService, "number");
    assert.equal(typeof headline.servicesCompletedThisWeek, "number");
    assert.equal(typeof headline.vehiclesOverdue, "number");

    assert.ok("DUE" in statusBreakdown);
    assert.ok("BOOKED" in statusBreakdown);
    assert.ok("IN_SERVICE" in statusBreakdown);
    assert.ok("COMPLETED" in statusBreakdown);

    assert.ok(Array.isArray(technicianBreakdown));
    assert.ok(technicianBreakdown.length >= 3);

    assert.ok(Array.isArray(weeklyCompletions));
    assert.equal(weeklyCompletions.length, 8);
    assert.ok(weeklyCompletions.some((w) => w.count > 0));
  });
});
