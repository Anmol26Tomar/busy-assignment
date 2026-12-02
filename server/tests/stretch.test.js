const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const { prisma, disconnectDatabase } = require("../src/db/prisma");

describe("Stretch Features — Trips, Fuel Efficiency, Parts Inventory, and Inspections API", () => {
  const createdVehicleIds = [];
  const createdPartIds = [];
  let managerToken = "";
  let techToken = "";

  after(async () => {
    if (createdVehicleIds.length > 0) {
      await prisma.overdueAlert.updateMany({
        where: { vehicleId: { in: createdVehicleIds }, isDismissed: false },
        data: { isDismissed: true, dismissedAt: new Date() },
      });
      await prisma.vehicle.updateMany({
        where: { id: { in: createdVehicleIds } },
        data: { isArchived: true, archivedAt: new Date() },
      });
    }
    await disconnectDatabase();
  });

  it("logs driver trips, advances odometer, and enforces monotonic reading", async () => {
    const mgr = await request(app)
      .post("/api/auth/login")
      .send({ email: "rajesh.manager@fleetops.in", password: "Manager123!" });
    assert.equal(mgr.status, 200);
    managerToken = mgr.body.data.token;

    const tech = await request(app)
      .post("/api/auth/login")
      .send({ email: "priya.tech@fleetops.in", password: "Tech123!" });
    assert.equal(tech.status, 200);
    techToken = tech.body.data.token;

    const reg = `STR-${Date.now().toString().slice(-4)}`;
    const vehRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: reg,
        make: "Tata",
        model: "Ace Gold",
        currentOdometer: 10000,
        dateIntervalDays: 90,
        mileageInterval: 500,
      });
    assert.equal(vehRes.status, 201);
    const vehicleId = vehRes.body.data.vehicle.id;
    createdVehicleIds.push(vehicleId);

    // Reject backward end odometer
    const badTrip = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        driverName: "Vikram Rathore",
        origin: "Pune",
        destination: "Mumbai",
        startOdometer: 9500,
        endOdometer: 9900,
      });
    assert.equal(badTrip.status, 400);

    // Log trip crossing mileage interval (10000 -> 10600 >= 500 km interval)
    const tripRes = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        driverName: "Vikram Rathore",
        origin: "Pune Chakan",
        destination: "Mumbai JNPT",
        startOdometer: 10000,
        endOdometer: 10600,
      });
    assert.equal(tripRes.status, 201);
    assert.equal(tripRes.body.data.trip.distanceKm, 600);

    // Vehicle odometer updated & due service record auto-created
    const vehAfter = await request(app)
      .get(`/api/vehicles/${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(vehAfter.body.data.vehicle.currentOdometer, 10600);
    assert.ok(vehAfter.body.data.vehicle.serviceRecords.some((r) => r.status === "DUE"));
  });

  it("tracks fuel purchases and computes km/L and INR/km efficiency", async () => {
    const vehicleId = createdVehicleIds[0];

    const f1 = await request(app)
      .post("/api/fuel")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        odometer: 10600,
        litres: 20,
        costInr: 1840,
        fuelType: "Diesel",
        stationName: "IndianOil Lonavala",
      });
    assert.equal(f1.status, 201);

    const f2 = await request(app)
      .post("/api/fuel")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        odometer: 10900,
        litres: 20,
        costInr: 1800,
        fuelType: "Diesel",
        stationName: "HPCL Pune",
      });
    assert.equal(f2.status, 201);

    const listRes = await request(app)
      .get(`/api/fuel?vehicleId=${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(listRes.status, 200);
    const secondFill = listRes.body.data.fuelLogs.find((l) => l.odometer === 10900);
    assert.equal(secondFill.kmPerLitre, 15);
    assert.equal(secondFill.costPerKm, 6);
  });

  it("manages parts inventory, atomic stock deduction on service records, and restock", async () => {
    const sku = `SKU-${Date.now().toString().slice(-5)}`;

    // Technicians cannot create SKU catalog entries
    const techAttempt = await request(app)
      .post("/api/parts")
      .set("Authorization", `Bearer ${techToken}`)
      .send({ sku, name: "Oil Filter", category: "Filters", stockQty: 10, unitCostInr: 450 });
    assert.equal(techAttempt.status, 403);

    const createPart = await request(app)
      .post("/api/parts")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ sku, name: "Oil Filter", category: "Filters", stockQty: 4, reorderLevel: 5, unitCostInr: 500 });
    assert.equal(createPart.status, 201);
    const partId = createPart.body.data.part.id;
    createdPartIds.push(partId);
    assert.equal(createPart.body.data.part.isLowStock, true);

    // Get DUE service record for our test vehicle
    const vehRes = await request(app)
      .get(`/api/vehicles/${createdVehicleIds[0]}`)
      .set("Authorization", `Bearer ${managerToken}`);
    const serviceId = vehRes.body.data.vehicle.serviceRecords[0].id;

    // Reject exceeding stock
    const overStock = await request(app)
      .post(`/api/services/${serviceId}/parts`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ partId, quantity: 99 });
    assert.equal(overStock.status, 400);

    // Attach 2 units -> stock becomes 2
    const attach = await request(app)
      .post(`/api/services/${serviceId}/parts`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ partId, quantity: 2 });
    assert.equal(attach.status, 201);
    const usageId = attach.body.data.usage.id;

    const svcDetail = await request(app)
      .get(`/api/services/${serviceId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(svcDetail.body.data.service.partsCostInr, 1000);

    // Remove usage -> stock restored to 4
    const remove = await request(app)
      .delete(`/api/services/${serviceId}/parts/${usageId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(remove.status, 200);

    // Restock +6 -> stock becomes 10
    const restock = await request(app)
      .patch(`/api/parts/${partId}/restock`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ addQty: 6 });
    assert.equal(restock.status, 200);
    assert.equal(restock.body.data.part.stockQty, 10);
    assert.equal(restock.body.data.part.isLowStock, false);
  });

  it("creates vehicle inspection checklists and computes overall PASS/WARN/FAIL status", async () => {
    const vehicleId = createdVehicleIds[0];

    const inspRes = await request(app)
      .post("/api/inspections")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        inspectionType: "PRE_TRIP",
        odometer: 10900,
        items: [
          { key: "brakes", label: "Brakes", status: "FAIL", remark: "Pad worn" },
          { key: "tyres", label: "Tyres", status: "PASS", remark: "" },
        ],
        notes: "Hold vehicle until brake pad kit fitted.",
      });
    assert.equal(inspRes.status, 201);
    assert.equal(inspRes.body.data.inspection.overallStatus, "FAIL");

    const listRes = await request(app)
      .get(`/api/inspections?vehicleId=${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.summary.failCount >= 1, true);
  });

  it("supports renewals, cost reporting, driver assignment, GPS tracking, and warranty/recall workflows", async () => {
    const vehicleId = createdVehicleIds[0];

    // 1. Assign driver
    const driverRes = await request(app)
      .patch(`/api/fleet-ops/vehicles/${vehicleId}/driver`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        assignedDriverName: "Manoj Tiwari",
        assignedDriverPhone: "+91 98220 77889",
        assignedDriverLicense: "MH14-2020-0011223",
      });
    assert.equal(driverRes.status, 200);
    assert.equal(driverRes.body.data.vehicle.assignedDriverName, "Manoj Tiwari");

    // 2. Update statutory compliance & check renewals watchlist
    const soonDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const compRes = await request(app)
      .patch(`/api/fleet-ops/vehicles/${vehicleId}/compliance`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        insuranceProvider: "ICICI Lombard Commercial",
        insuranceExpiryDate: soonDate,
      });
    assert.equal(compRes.status, 200);

    const renewalsRes = await request(app)
      .get("/api/fleet-ops/renewals")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(renewalsRes.status, 200);
    const matchedReminder = renewalsRes.body.data.reminders.find((r) => r.id === vehicleId);
    assert.ok(matchedReminder);
    assert.equal(matchedReminder.insuranceStatus.status, "EXPIRING_SOON");

    // 3. Send live GPS ping & list locations
    const gpsRes = await request(app)
      .post(`/api/fleet-ops/vehicles/${vehicleId}/location`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        currentLat: 19.076,
        currentLng: 72.8777,
        lastLocationName: "Mumbai Bhiwandi Logistics Park",
        trackingStatus: "Moving",
      });
    assert.equal(gpsRes.status, 200);
    assert.equal(gpsRes.body.data.vehicle.trackingStatus, "Moving");

    const locList = await request(app)
      .get("/api/fleet-ops/locations")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(locList.status, 200);
    assert.equal(locList.body.data.summary.movingCount >= 1, true);

    // 4. Cost reporting aggregation
    const costRes = await request(app)
      .get(`/api/fleet-ops/costs?vehicleId=${vehicleId}&months=6`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(costRes.status, 200);
    assert.equal(costRes.body.data.monthlyTrend.length, 6);
    assert.ok(costRes.body.data.summary.totalFleetSpendInr >= 0);

    // 5. Warranty claim / recall create & resolve
    const wrCreate = await request(app)
      .post("/api/fleet-ops/warranty-recalls")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        vehicleId,
        recordType: "WARRANTY_CLAIM",
        title: "Alternator Regulator Coverage Claim",
        referenceNumber: `WC-${Date.now().toString().slice(-5)}`,
        status: "OPEN",
      });
    assert.equal(wrCreate.status, 201);
    const wrId = wrCreate.body.data.record.id;

    const wrResolve = await request(app)
      .patch(`/api/fleet-ops/warranty-recalls/${wrId}/status`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "RESOLVED" });
    assert.equal(wrResolve.status, 200);
    assert.equal(wrResolve.body.data.record.status, "RESOLVED");

    const wrList = await request(app)
      .get("/api/fleet-ops/warranty-recalls")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(wrList.status, 200);
    assert.ok(wrList.body.data.records.some((r) => r.id === wrId && r.status === "RESOLVED"));
  });
});
