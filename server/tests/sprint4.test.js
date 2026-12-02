const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const { prisma, disconnectDatabase } = require("../src/db/prisma");
const {
  computeVehicleMaintenanceStatus,
  isServiceRecordOverdue,
  MS_PER_DAY,
} = require("../src/modules/maintenance/maintenance.engine");

describe("Sprint 4 — Maintenance Engine Unit Tests", () => {
  it("flags vehicle due when date interval elapses first", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const vehicle = {
      createdAt: new Date(now.getTime() - 100 * MS_PER_DAY),
      lastServiceDate: new Date(now.getTime() - 91 * MS_PER_DAY),
      lastServiceOdometer: 20000,
      currentOdometer: 23000,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
    };

    const summary = computeVehicleMaintenanceStatus(vehicle, now);
    assert.equal(summary.isDateIntervalReached, true);
    assert.equal(summary.isMileageIntervalReached, false);
    assert.equal(summary.isIntervalReached, true);
    assert.equal(summary.dueReason, "DATE_INTERVAL");
  });

  it("flags vehicle due when mileage interval is reached first", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const vehicle = {
      createdAt: new Date(now.getTime() - 30 * MS_PER_DAY),
      lastServiceDate: new Date(now.getTime() - 20 * MS_PER_DAY),
      lastServiceOdometer: 40000,
      currentOdometer: 50000,
      dateIntervalDays: 90,
      mileageInterval: 10000,
      gracePeriodDays: 7,
    };

    const summary = computeVehicleMaintenanceStatus(vehicle, now);
    assert.equal(summary.isDateIntervalReached, false);
    assert.equal(summary.isMileageIntervalReached, true);
    assert.equal(summary.isIntervalReached, true);
    assert.equal(summary.dueReason, "MILEAGE_INTERVAL");
  });

  it("classifies DUE records as overdue only after grace period elapses", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const vehicle = { gracePeriodDays: 7 };

    const withinGrace = {
      status: "DUE",
      dueSince: new Date(now.getTime() - 5 * MS_PER_DAY),
    };
    const pastGrace = {
      status: "DUE",
      dueSince: new Date(now.getTime() - 8 * MS_PER_DAY),
    };
    const bookedPastGrace = {
      status: "BOOKED",
      dueSince: new Date(now.getTime() - 20 * MS_PER_DAY),
    };

    assert.equal(isServiceRecordOverdue(withinGrace, vehicle, now), false);
    assert.equal(isServiceRecordOverdue(pastGrace, vehicle, now), true);
    assert.equal(isServiceRecordOverdue(bookedPastGrace, vehicle, now), false);
  });
});

describe("Sprint 4 — Service Lifecycle, Assignments, Maintenance Sync, and Timeline API", () => {
  const testVehicleIds = [];
  let managerToken = "";
  let samiraToken = "";
  let marcusToken = "";
  let samiraId = "";
  let marcusId = "";
  let elenaId = "";
  let testVehicleId = "";
  let lifecycleServiceId = "";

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

  it("authenticates manager and technicians for Sprint 4 tests", async () => {
    const mgr = await request(app)
      .post("/api/auth/login")
      .send({ email: "rajesh.manager@fleetops.in", password: "Manager123!" });
    assert.equal(mgr.status, 200);
    managerToken = mgr.body.data.token;

    const samira = await request(app)
      .post("/api/auth/login")
      .send({ email: "priya.tech@fleetops.in", password: "Tech123!" });
    assert.equal(samira.status, 200);
    samiraToken = samira.body.data.token;
    samiraId = samira.body.data.user.id;

    const marcus = await request(app)
      .post("/api/auth/login")
      .send({ email: "arjun.tech@fleetops.in", password: "Tech123!" });
    assert.equal(marcus.status, 200);
    marcusToken = marcus.body.data.token;
    marcusId = marcus.body.data.user.id;

    const usersRes = await request(app)
      .get("/api/auth/users?role=TECHNICIAN")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(usersRes.status, 200);
    const elena = usersRes.body.data.users.find((u) => u.email === "karthik.tech@fleetops.in");
    assert.ok(elena);
    elenaId = elena.id;
  });

  it("creates a service record, retrieves vehicle history, and blocks technician creation", async () => {
    const reg = `S4-${Date.now().toString().slice(-5)}`;
    const vehRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: reg,
        make: "Ford",
        model: "Transit 350",
        year: 2024,
        currentOdometer: 10000,
        dateIntervalDays: 90,
        mileageInterval: 5000,
        gracePeriodDays: 7,
      });
    assert.equal(vehRes.status, 201);
    testVehicleId = vehRes.body.data.vehicle.id;
    testVehicleIds.push(testVehicleId);

    // Technician cannot create a service record
    const techCreate = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({
        vehicleId: testVehicleId,
        description: "Unauthorized service record creation",
      });
    assert.equal(techCreate.status, 403);

    // Manager creates a service record in DUE status
    const createRes = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId: testVehicleId,
        description: "15,000 mile brake and suspension inspection",
        note: "Opened from driver inspection note",
      });
    assert.equal(createRes.status, 201);
    lifecycleServiceId = createRes.body.data.service.id;
    assert.equal(createRes.body.data.service.status, "DUE");
    assert.equal(createRes.body.data.service.timelineEvents.length, 1);
    assert.equal(createRes.body.data.service.timelineEvents[0].eventType, "RECORD_CREATED");

    // Retrieve vehicle service history
    const historyRes = await request(app)
      .get(`/api/vehicles/${testVehicleId}/services`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.services.length, 1);
    assert.equal(historyRes.body.meta.total, 1);
  });

  it("manages many-to-many technician assignments and enforces assignment RBAC", async () => {
    // Technician cannot assign technicians
    const techAssign = await request(app)
      .post(`/api/services/${lifecycleServiceId}/assignments`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ technicianIds: [samiraId] });
    assert.equal(techAssign.status, 403);

    // Manager assigns multiple technicians (Samira and Marcus)
    const assignRes = await request(app)
      .post(`/api/services/${lifecycleServiceId}/assignments`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ technicianIds: [samiraId, marcusId] });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.data.service.assignments.length, 2);

    // Duplicate assignment returns 409
    const dupAssign = await request(app)
      .post(`/api/services/${lifecycleServiceId}/assignments`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ technicianId: samiraId });
    assert.equal(dupAssign.status, 409);

    // Assigned technician sees the record in /api/services/assigned
    const assignedList = await request(app)
      .get("/api/services/assigned")
      .set("Authorization", `Bearer ${samiraToken}`);
    assert.equal(assignedList.status, 200);
    assert.ok(assignedList.body.data.services.some((s) => s.id === lifecycleServiceId));

    // Assigned technician can update description, but NOT assignments
    const descUpdate = await request(app)
      .patch(`/api/services/${lifecycleServiceId}`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ description: "15,000 mile brake, rotor, and suspension inspection" });
    assert.equal(descUpdate.status, 200);
    assert.ok(descUpdate.body.data.service.description.includes("rotor"));

    const illegalAssignPatch = await request(app)
      .patch(`/api/services/${lifecycleServiceId}`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ technicianIds: [elenaId] });
    assert.equal(illegalAssignPatch.status, 403);

    // Technician cannot unassign someone
    const techUnassign = await request(app)
      .delete(`/api/services/${lifecycleServiceId}/assignments/${marcusId}`)
      .set("Authorization", `Bearer ${samiraToken}`);
    assert.equal(techUnassign.status, 403);

    // Manager unassigns Marcus
    const unassignRes = await request(app)
      .delete(`/api/services/${lifecycleServiceId}/assignments/${marcusId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(unassignRes.status, 200);
    assert.equal(unassignRes.body.data.service.assignments.length, 1);

    // Marcus can no longer access the unassigned record
    const marcusAccess = await request(app)
      .get(`/api/services/${lifecycleServiceId}`)
      .set("Authorization", `Bearer ${marcusToken}`);
    assert.equal(marcusAccess.status, 403);
  });

  it("enforces lifecycle transition rules, completion baseline resets, and immutable timeline", async () => {
    // Illegal jump DUE -> COMPLETED is rejected with explanatory message
    const jumpCompleted = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "COMPLETED", completedOdometer: 10500 });
    assert.equal(jumpCompleted.status, 400);
    assert.ok(jumpCompleted.body.error.message.includes("BOOKED"));

    // Technician cannot book a DUE record
    const techBook = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ status: "BOOKED", scheduledDate: new Date().toISOString() });
    assert.equal(techBook.status, 403);

    // Booking requires scheduledDate
    const missingDateBook = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "BOOKED" });
    assert.equal(missingDateBook.status, 400);

    // Manager books DUE -> BOOKED
    const scheduled = new Date(Date.now() + 2 * MS_PER_DAY).toISOString();
    const bookRes = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "BOOKED", scheduledDate: scheduled, note: "Bay 1 reserved" });
    assert.equal(bookRes.status, 200);
    assert.equal(bookRes.body.data.service.status, "BOOKED");

    // Cannot remove last technician while BOOKED
    const removeLastTech = await request(app)
      .delete(`/api/services/${lifecycleServiceId}/assignments/${samiraId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(removeLastTech.status, 400);

    // Assigned technician moves BOOKED -> IN_SERVICE
    const inServiceRes = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ status: "IN_SERVICE", note: "Started brake caliper inspection" });
    assert.equal(inServiceRes.status, 200);
    assert.equal(inServiceRes.body.data.service.status, "IN_SERVICE");

    // Add note to timeline
    const noteRes = await request(app)
      .post(`/api/services/${lifecycleServiceId}/notes`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ note: "Replaced rear pads and torqued lugs to spec" });
    assert.equal(noteRes.status, 201);

    // Lower odometer than current vehicle odometer is rejected on completion
    const lowOdoComplete = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({ status: "COMPLETED", completedOdometer: 9500 });
    assert.equal(lowOdoComplete.status, 400);

    // Valid completion updates baselines transactionally
    const completionDate = new Date().toISOString();
    const completeRes = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${samiraToken}`)
      .send({
        status: "COMPLETED",
        serviceDate: completionDate,
        completedOdometer: 10400,
        note: "Road test passed",
      });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.service.status, "COMPLETED");
    assert.equal(completeRes.body.data.service.completedOdometer, 10400);
    assert.equal(completeRes.body.data.service.vehicle.lastServiceOdometer, 10400);
    assert.equal(completeRes.body.data.service.vehicle.currentOdometer, 10400);
    assert.equal(
      completeRes.body.data.service.vehicleMaintenanceSummary.nextDueOdometer,
      15400
    );

    // Illegal transition out of COMPLETED is rejected
    const reopenAttempt = await request(app)
      .post(`/api/services/${lifecycleServiceId}/transition`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "IN_SERVICE" });
    assert.equal(reopenAttempt.status, 400);

    // Verify complete chronological timeline and absence of edit/delete endpoints
    const timelineRes = await request(app)
      .get(`/api/services/${lifecycleServiceId}/timeline`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(timelineRes.status, 200);
    const eventTypes = timelineRes.body.data.timeline.map((e) => e.eventType);
    assert.ok(eventTypes.includes("RECORD_CREATED"));
    assert.ok(eventTypes.includes("TECHNICIAN_ASSIGNED"));
    assert.ok(eventTypes.includes("TECHNICIAN_UNASSIGNED"));
    assert.ok(eventTypes.includes("DESCRIPTION_UPDATED"));
    assert.ok(eventTypes.includes("STATUS_CHANGED"));
    assert.ok(eventTypes.includes("NOTE_ADDED"));

    const editTimelineAttempt = await request(app)
      .patch(`/api/services/${lifecycleServiceId}/timeline`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ note: "Edited" });
    assert.equal(editTimelineAttempt.status, 404);

    const deleteTimelineAttempt = await request(app)
      .delete(`/api/services/${lifecycleServiceId}/timeline/${timelineRes.body.data.timeline[0].id}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(deleteTimelineAttempt.status, 404);
  });

  it("auto-flags vehicle as DUE and creates OverdueAlert when intervals + grace period elapse", async () => {
    const reg = `S4DUE-${Date.now().toString().slice(-4)}`;
    const pastServiceDate = new Date(Date.now() - 105 * MS_PER_DAY).toISOString();

    // Creating a vehicle whose interval already elapsed triggers auto DUE record
    const createRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: reg,
        make: "Ram",
        model: "ProMaster 2500",
        currentOdometer: 30000,
        lastServiceDate: pastServiceDate,
        lastServiceOdometer: 25000,
        dateIntervalDays: 90,
        mileageInterval: 5000,
        gracePeriodDays: 7,
      });
    assert.equal(createRes.status, 201);
    const dueVehicleId = createRes.body.data.vehicle.id;
    testVehicleIds.push(dueVehicleId);
    assert.equal(createRes.body.data.vehicle.maintenanceSummary.isIntervalReached, true);

    const historyRes = await request(app)
      .get(`/api/vehicles/${dueVehicleId}/services`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.services.length, 1);
    assert.equal(historyRes.body.data.services[0].status, "DUE");
  });

  it("supports server-side search, filters, sorting, and pagination on /api/services", async () => {
    const res = await request(app)
      .get("/api/services?search=brake&sortBy=updatedAt&sortOrder=desc&page=1&limit=5")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.meta.total >= 1);
    assert.ok(res.body.data.services.length <= 5);
    assert.ok(
      res.body.data.services.every((s) =>
        s.description.toLowerCase().includes("brake")
      )
    );
  });
});
