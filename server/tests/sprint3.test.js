const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../src/app");
const { prisma, disconnectDatabase, withDatabaseRetry } = require("../src/db/prisma");
const {
  DEFAULT_INTERVAL_MS,
  resolveKeepAliveTarget,
  startKeepAlive,
} = require("../src/utils/keepAlive");

describe("Sprint 3 — Express Foundation, Auth, RBAC, and Vehicles API", () => {
  const createdVehicleIds = [];
  const createdUserIds = [];
  let managerToken = "";
  let techToken = "";

  after(async () => {
    if (createdVehicleIds.length > 0) {
      await prisma.vehicle.deleteMany({
        where: { id: { in: createdVehicleIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await disconnectDatabase();
  });

  it("GET /api/health returns database status", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, "ok");
    assert.equal(res.body.data.database, "neondb");
  });

  it("returns 404 consistent JSON for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, "NOT_FOUND");
  });

  it("rejects invalid login and unauthenticated requests", async () => {
    const badLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "rajesh.manager@fleetops.in", password: "WrongPassword!" });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.success, false);
    assert.equal(badLogin.body.error.code, "UNAUTHORIZED");

    const unauthMe = await request(app).get("/api/auth/me");
    assert.equal(unauthMe.status, 401);

    const unauthVehicles = await request(app).get("/api/vehicles");
    assert.equal(unauthVehicles.status, 401);
  });

  it("allows valid fleet manager login and retrieves /api/auth/me", async () => {
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "rajesh.manager@fleetops.in", password: "Manager123!" });

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.success, true);
    assert.ok(loginRes.body.data.token);
    assert.equal(loginRes.body.data.user.role, "FLEET_MANAGER");
    assert.equal(loginRes.body.data.user.passwordHash, undefined);
    assert.ok(loginRes.headers["set-cookie"]?.[0].includes("fleet_token="));

    managerToken = loginRes.body.data.token;

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, "rajesh.manager@fleetops.in");
  });

  it("supports manager-only user registration and logout token revocation", async () => {
    const uniqueEmail = `temp.tech.${Date.now()}@fleetops.in`;
    const regRes = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        name: "Temp Technician",
        email: uniqueEmail,
        password: "TempPassword123!",
        role: "TECHNICIAN",
      });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.data.user.email, uniqueEmail);
    assert.equal(regRes.body.data.user.passwordHash, undefined);
    createdUserIds.push(regRes.body.data.user.id);

    const tempLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: uniqueEmail, password: "TempPassword123!" });
    assert.equal(tempLogin.status, 200);
    const tempToken = tempLogin.body.data.token;

    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${tempToken}`);
    assert.equal(logoutRes.status, 200);

    const postLogoutMe = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tempToken}`);
    assert.equal(postLogoutMe.status, 401);
    assert.equal(postLogoutMe.body.error.code, "UNAUTHORIZED");
  });

  it("validates request payloads and returns structured validation errors", async () => {
    const invalidVehicle = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: "",
        make: "Ford",
        model: "Transit",
        currentOdometer: -10,
        dateIntervalDays: 0,
        mileageInterval: 5000,
      });

    assert.equal(invalidVehicle.status, 400);
    assert.equal(invalidVehicle.body.success, false);
    assert.equal(invalidVehicle.body.error.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(invalidVehicle.body.error.details));
    assert.ok(invalidVehicle.body.error.details.length >= 2);
  });

  it("allows managers to create, list, edit, archive, and restore vehicles while preserving history", async () => {
    const regNum = `TMP-${Date.now().toString().slice(-5)}`;
    const createRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: regNum.toLowerCase(),
        make: "Ford",
        model: "Transit Connect",
        year: 2024,
        currentOdometer: 15000,
        dateIntervalDays: 90,
        mileageInterval: 7500,
        gracePeriodDays: 7,
      });

    assert.equal(createRes.status, 201);
    const vehicleId = createRes.body.data.vehicle.id;
    createdVehicleIds.push(vehicleId);
    assert.equal(createRes.body.data.vehicle.registrationNumber, regNum);

    // Duplicate registration rejected
    const dupRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        registrationNumber: regNum,
        make: "Ford",
        model: "Transit Connect",
        currentOdometer: 15000,
        dateIntervalDays: 90,
        mileageInterval: 7500,
      });
    assert.equal(dupRes.status, 409);

    // Edit odometer upward succeeds
    const editRes = await request(app)
      .patch(`/api/vehicles/${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ currentOdometer: 16200, dateIntervalDays: 120 });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.vehicle.currentOdometer, 16200);
    assert.equal(editRes.body.data.vehicle.dateIntervalDays, 120);

    // Lowering odometer is rejected
    const lowerOdoRes = await request(app)
      .patch(`/api/vehicles/${vehicleId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ currentOdometer: 15500 });
    assert.equal(lowerOdoRes.status, 400);
    assert.equal(lowerOdoRes.body.error.code, "BAD_REQUEST");

    // Archive removes from default view
    const archiveRes = await request(app)
      .post(`/api/vehicles/${vehicleId}/archive`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(archiveRes.status, 200);
    assert.equal(archiveRes.body.data.vehicle.isArchived, true);

    const activeList = await request(app)
      .get("/api/vehicles")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(activeList.status, 200);
    assert.equal(
      activeList.body.data.vehicles.some((v) => v.id === vehicleId),
      false
    );

    const archivedList = await request(app)
      .get("/api/vehicles?archived=true&limit=100")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(archivedList.status, 200);
    assert.equal(
      archivedList.body.data.vehicles.some((v) => v.id === vehicleId),
      true
    );

    // Restore brings it back
    const restoreRes = await request(app)
      .post(`/api/vehicles/${vehicleId}/restore`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.body.data.vehicle.isArchived, false);

    // Seeded archived vehicle MH14 PQ 9012 keeps its service history and cannot be hard-deleted
    const archivedVeh = archivedList.body.data.vehicles.find(
      (v) => v.registrationNumber === "MH14 PQ 9012"
    );
    assert.ok(archivedVeh, "Expected seeded archived vehicle MH14 PQ 9012");

    const archivedDetail = await request(app)
      .get(`/api/vehicles/${archivedVeh.id}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(archivedDetail.status, 200);
    assert.ok(archivedDetail.body.data.vehicle.serviceRecords.length >= 1);

    const deleteWithHistory = await request(app)
      .delete(`/api/vehicles/${archivedVeh.id}`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(deleteWithHistory.status, 409);
  });

  it("enforces RBAC: technicians cannot perform manager-only actions or view unassigned vehicles", async () => {
    const techLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "priya.tech@fleetops.in", password: "Tech123!" });
    assert.equal(techLogin.status, 200);
    techToken = techLogin.body.data.token;

    // Cannot register users
    const regAttempt = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${techToken}`)
      .send({
        name: "Unauthorized",
        email: "nope@fleetops.in",
        password: "Password123!",
      });
    assert.equal(regAttempt.status, 403);
    assert.equal(regAttempt.body.error.code, "FORBIDDEN");

    // Cannot create vehicles
    const createAttempt = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${techToken}`)
      .send({
        registrationNumber: "NOPE-001",
        make: "Tata",
        model: "Ace Gold",
        currentOdometer: 1000,
        dateIntervalDays: 90,
        mileageInterval: 5000,
      });
    assert.equal(createAttempt.status, 403);

    // Technician sees only vehicles with records assigned to them
    const techList = await request(app)
      .get("/api/vehicles")
      .set("Authorization", `Bearer ${techToken}`);
    assert.equal(techList.status, 200);
    const regs = techList.body.data.vehicles.map((v) => v.registrationNumber);
    assert.ok(regs.includes("KA03 EF 2154"));
    assert.equal(regs.includes("UP32 CD 7390"), false);

    // Find UP32 CD 7390 ID as manager and verify technician gets 403 on it
    const managerList = await request(app)
      .get("/api/vehicles?search=UP32")
      .set("Authorization", `Bearer ${managerToken}`);
    const unassignedVehId = managerList.body.data.vehicles[0].id;

    const unassignedDetail = await request(app)
      .get(`/api/vehicles/${unassignedVehId}`)
      .set("Authorization", `Bearer ${techToken}`);
    assert.equal(unassignedDetail.status, 403);

    // Cannot edit, archive, or restore vehicles
    const editAttempt = await request(app)
      .patch(`/api/vehicles/${unassignedVehId}`)
      .set("Authorization", `Bearer ${techToken}`)
      .send({ currentOdometer: 99999 });
    assert.equal(editAttempt.status, 403);

    const archiveAttempt = await request(app)
      .post(`/api/vehicles/${unassignedVehId}/archive`)
      .set("Authorization", `Bearer ${techToken}`);
    assert.equal(archiveAttempt.status, 403);

    const restoreAttempt = await request(app)
      .post(`/api/vehicles/${unassignedVehId}/restore`)
      .set("Authorization", `Bearer ${techToken}`);
    assert.equal(restoreAttempt.status, 403);
  });

  it("POST /api/auth/signup requires technician-only pending registration and manager verification before login", async () => {
    const email = `signup_${Date.now()}@fleetops.in`;

    // Reject attempts to signup as FLEET_MANAGER
    const mgrAttempt = await request(app).post("/api/auth/signup").send({
      name: "Unauthorized Manager",
      email,
      password: "Password123!",
      phone: "+91 98200 11223",
      specialty: "Fleet Management",
      experienceYears: 5,
      location: "Mumbai",
      role: "FLEET_MANAGER",
    });
    assert.equal(mgrAttempt.status, 400);

    // Reject non-10-digit mobile numbers, non-+91 codes, weak password, and numeric names
    const badPhoneRes = await request(app).post("/api/auth/signup").send({
      name: "Siddharth Rao",
      email,
      password: "Password123!",
      phone: "98200",
      specialty: "BS6 Diesel",
      experienceYears: 5,
      location: "Pune Chakan Hub",
    });
    assert.equal(badPhoneRes.status, 400);

    const foreignCodeRes = await request(app).post("/api/auth/signup").send({
      name: "Siddharth Rao",
      email,
      password: "Password123!",
      phone: "+1 9820011223",
      specialty: "BS6 Diesel",
      experienceYears: 5,
      location: "Pune Chakan Hub",
    });
    assert.equal(foreignCodeRes.status, 400);

    const weakPwdRes = await request(app).post("/api/auth/signup").send({
      name: "12345",
      email,
      password: "weakpassword",
      phone: "9820011223",
      specialty: "BS6 Diesel",
      experienceYears: 5,
      location: "Pune Chakan Hub",
    });
    assert.equal(weakPwdRes.status, 400);

    // Valid technician signup accepts raw 10-digit mobile and normalizes with fixed +91
    const signupRes = await request(app).post("/api/auth/signup").send({
      name: "Siddharth Rao",
      email,
      password: "Password123!",
      phone: "9820011223",
      specialty: "BS6 Diesel & Hydraulics",
      experienceYears: 5,
      location: "Pune Chakan Hub",
    });

    assert.equal(signupRes.status, 201);
    assert.equal(signupRes.body.success, true);
    assert.equal(signupRes.body.data.pendingApproval, true);
    assert.equal(signupRes.body.data.token, undefined);
    assert.equal(signupRes.body.data.user.phone, "+91 98200 11223");
    assert.equal(signupRes.body.data.user.email, email);
    assert.equal(signupRes.body.data.user.role, "TECHNICIAN");
    assert.equal(signupRes.body.data.user.status, "PENDING");
    const newTechId = signupRes.body.data.user.id;
    createdUserIds.push(newTechId);

    // Login blocked until verified by Fleet Manager
    const blockedLogin = await request(app).post("/api/auth/login").send({
      email,
      password: "Password123!",
    });
    assert.equal(blockedLogin.status, 403);

    // Listed in manager pending queue
    const pendingRes = await request(app)
      .get("/api/auth/pending-technicians")
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(pendingRes.status, 200);
    assert.ok(pendingRes.body.data.users.some((u) => u.id === newTechId));

    // Manager approves technician
    const approveRes = await request(app)
      .post(`/api/auth/users/${newTechId}/approve`)
      .set("Authorization", `Bearer ${managerToken}`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.user.status, "APPROVED");

    // Approved technician can now sign in
    const allowedLogin = await request(app).post("/api/auth/login").send({
      email,
      password: "Password123!",
    });
    assert.equal(allowedLogin.status, 200);
    assert.ok(allowedLogin.body.data.token);
  });

  it("withDatabaseRetry recovers from transient Neon connection errors", async () => {
    let calls = 0;
    const result = await withDatabaseRetry(
      async () => {
        calls += 1;
        if (calls < 3) {
          const err = new Error(
            "Can't reach database server at ep-bold-grass-bdctvhmv-pooler.c-8.us-east-2.aws.neon.tech:5432"
          );
          err.code = "P1001";
          throw err;
        }
        return "recovered";
      },
      { retries: 2, baseDelayMs: 10 }
    );

    assert.equal(result, "recovered");
    assert.equal(calls, 3);
  });

  it("keepAlive utility resolves Render URL and pings every 14 minutes", async () => {
    assert.equal(DEFAULT_INTERVAL_MS, 14 * 60 * 1000);
    assert.equal(
      resolveKeepAliveTarget({ renderExternalUrl: "https://fleetops-api.onrender.com/" }),
      "https://fleetops-api.onrender.com/api/health"
    );
    assert.equal(
      resolveKeepAliveTarget({
        keepAliveUrl: "https://custom.example.com/health",
        renderExternalUrl: "https://fleetops-api.onrender.com",
      }),
      "https://custom.example.com/health"
    );

    let pingCount = 0;
    const silentLogger = { log: () => {}, warn: () => {} };
    const handle = startKeepAlive({
      targetUrl: "https://fleetops-api.onrender.com/api/health",
      intervalMs: 25,
      fetchImpl: async () => {
        pingCount += 1;
        return { ok: true, status: 200 };
      },
      logger: silentLogger,
    });

    await new Promise((resolve) => setTimeout(resolve, 65));
    handle.stop();
    assert.equal(pingCount >= 2, true);
  });
});
