const { prisma, disconnectDatabase } = require("../src/db/prisma");

async function verifyTimelineImmutability() {
  const sample = await prisma.serviceTimelineEvent.findFirst();
  if (!sample) {
    throw new Error("Expected at least one ServiceTimelineEvent row to test immutability");
  }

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

  if (!updateBlocked || !deleteBlocked) {
    throw new Error(
      `Timeline immutability check failed (updateBlocked=${updateBlocked}, deleteBlocked=${deleteBlocked})`
    );
  }

  return { updateBlocked, deleteBlocked };
}

async function main() {
  const tables = await prisma.$queryRaw`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `;

  const columns = await prisma.$queryRaw`
    SELECT table_name, column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position;
  `;

  const counts = {
    User: await prisma.user.count(),
    Vehicle: await prisma.vehicle.count(),
    ServiceRecord: await prisma.serviceRecord.count(),
    TechnicianAssignment: await prisma.technicianAssignment.count(),
    ServiceTimelineEvent: await prisma.serviceTimelineEvent.count(),
  };

  const immutability = await verifyTimelineImmutability();

  console.log("=== TABLES ===");
  console.table(tables);
  console.log("=== SERVICE RECORD & TIMELINE COLUMNS ===");
  console.table(
    columns.filter((c) => c.table_name === "ServiceRecord" || c.table_name === "ServiceTimelineEvent")
  );
  console.log("=== SEEDED ROW COUNTS ===");
  console.table([counts]);
  console.log("=== APPEND-ONLY TRIGGER VERIFICATION ===");
  console.log(immutability);
}

main()
  .catch((err) => {
    console.error("Schema verification failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
