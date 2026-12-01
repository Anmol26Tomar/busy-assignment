const assert = require("node:assert/strict");
const { prisma, disconnectDatabase } = require("../src/db/prisma");
const { appendTimelineEvent, listTimelineEvents } = require("../src/db/timeline");

class RollbackTestSentinel extends Error {
  constructor() {
    super("ROLLBACK_TEST_TRANSACTION");
  }
}

async function verifyTimelineImmutability() {
  const sample = await prisma.serviceTimelineEvent.findFirst();
  assert(sample, "Expected at least one ServiceTimelineEvent row");

  let updateBlocked = false;
  try {
    await prisma.$executeRaw`
      UPDATE "ServiceTimelineEvent" SET note = 'tampered' WHERE id = ${sample.id}
    `;
  } catch (err) {
    updateBlocked = err.message.includes("append-only");
  }

  let deleteBlocked = false;
  try {
    await prisma.$executeRaw`
      DELETE FROM "ServiceTimelineEvent" WHERE id = ${sample.id}
    `;
  } catch (err) {
    deleteBlocked = err.message.includes("append-only");
  }

  assert.equal(updateBlocked, true, "Expected UPDATE on ServiceTimelineEvent to be blocked");
  assert.equal(deleteBlocked, true, "Expected DELETE on ServiceTimelineEvent to be blocked");
  return { updateBlocked, deleteBlocked };
}

async function verifyCoreCrudOperations() {
  const manager = await prisma.user.findFirst({ where: { role: "FLEET_MANAGER" } });
  const techs = await prisma.user.findMany({ where: { role: "TECHNICIAN" }, take: 2 });
  assert(manager, "Expected seeded FLEET_MANAGER");
  assert(techs.length >= 2, "Expected at least 2 seeded TECHNICIAN users");

  const results = {};

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Creating a vehicle
      const vehicle = await tx.vehicle.create({
        data: {
          registrationNumber: "TEST-999",
          make: "Ford",
          model: "E-Transit",
          year: 2024,
          currentOdometer: 12000,
          dateIntervalDays: 90,
          mileageInterval: 10000,
          gracePeriodDays: 7,
        },
      });
      results.createdVehicle = vehicle.registrationNumber;

      // 2. Creating a service record
      const record1 = await tx.serviceRecord.create({
        data: {
          vehicleId: vehicle.id,
          description: "Test Cycle 1 brake and battery inspection",
          status: "DUE",
        },
      });
      results.createdServiceRecord = record1.id;

      // 3. Assigning multiple technicians
      await tx.technicianAssignment.createMany({
        data: techs.map((t) => ({
          serviceRecordId: record1.id,
          technicianId: t.id,
        })),
      });
      results.assignedTechniciansCount = techs.length;

      // 4. Retrieving a vehicle's service records
      const vehicleRecords = await tx.serviceRecord.findMany({
        where: { vehicleId: vehicle.id },
        include: { assignments: true },
      });
      assert.equal(vehicleRecords.length, 1);
      assert.equal(vehicleRecords[0].assignments.length, techs.length);
      results.retrievedVehicleRecords = vehicleRecords.length;

      // 5. Retrieving services assigned to a technician
      const techRecords = await tx.serviceRecord.findMany({
        where: {
          assignments: {
            some: { technicianId: techs[0].id },
          },
        },
      });
      assert(techRecords.some((r) => r.id === record1.id));
      results.retrievedTechnicianRecords = techRecords.length;

      // 6. Creating timeline entries
      await appendTimelineEvent(
        {
          serviceRecordId: record1.id,
          actorId: manager.id,
          eventType: "RECORD_CREATED",
          newStatus: "DUE",
          note: "Initial test record created",
        },
        tx
      );
      await appendTimelineEvent(
        {
          serviceRecordId: record1.id,
          actorId: manager.id,
          eventType: "TECHNICIAN_ASSIGNED",
          targetTechnicianId: techs[0].id,
        },
        tx
      );
      const timeline = await listTimelineEvents(record1.id, tx);
      assert.equal(timeline.length, 2);
      results.createdTimelineEntries = timeline.length;

      // 7. Creating and dismissing an overdue alert (cycle 1), then verifying cycle 2 alert stays active
      const alert1 = await tx.overdueAlert.create({
        data: {
          vehicleId: vehicle.id,
          serviceRecordId: record1.id,
          cycleNumber: 1,
        },
      });
      assert.equal(alert1.isDismissed, false);

      const dismissedAlert1 = await tx.overdueAlert.update({
        where: { id: alert1.id },
        data: {
          isDismissed: true,
          dismissedAt: new Date(),
          dismissedById: manager.id,
        },
      });
      assert.equal(dismissedAlert1.isDismissed, true);
      assert.equal(dismissedAlert1.dismissedById, manager.id);

      const record2 = await tx.serviceRecord.create({
        data: {
          vehicleId: vehicle.id,
          description: "Test Cycle 2 overdue inspection",
          status: "DUE",
        },
      });
      const alert2 = await tx.overdueAlert.create({
        data: {
          vehicleId: vehicle.id,
          serviceRecordId: record2.id,
          cycleNumber: 2,
        },
      });
      assert.equal(alert2.isDismissed, false);
      results.alertCycleVerification = {
        cycle1Dismissed: dismissedAlert1.isDismissed,
        cycle2Active: !alert2.isDismissed,
      };

      throw new RollbackTestSentinel();
    });
  } catch (err) {
    if (!(err instanceof RollbackTestSentinel)) {
      throw err;
    }
  }

  return results;
}

async function main() {
  const tables = await prisma.$queryRaw`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `;

  const counts = {
    User: await prisma.user.count(),
    Vehicle: await prisma.vehicle.count(),
    ServiceRecord: await prisma.serviceRecord.count(),
    TechnicianAssignment: await prisma.technicianAssignment.count(),
    ServiceTimelineEvent: await prisma.serviceTimelineEvent.count(),
    OverdueAlert: await prisma.overdueAlert.count(),
    ActiveAlerts: await prisma.overdueAlert.count({ where: { isDismissed: false } }),
    DismissedAlerts: await prisma.overdueAlert.count({ where: { isDismissed: true } }),
  };

  const immutability = await verifyTimelineImmutability();
  const crudVerification = await verifyCoreCrudOperations();

  console.log("=== TABLES ===");
  console.table(tables);
  console.log("=== SEEDED ROW COUNTS ===");
  console.table([counts]);
  console.log("=== APPEND-ONLY TRIGGER VERIFICATION ===");
  console.log(immutability);
  console.log("=== CORE DATABASE OPERATIONS TEST (ROLLED BACK TRANSACTION) ===");
  console.log(crudVerification);
}

main()
  .catch((err) => {
    console.error("Schema verification failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
