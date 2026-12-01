const { checkDatabaseConnection, disconnectDatabase } = require("../src/db/prisma");

async function main() {
  try {
    const info = await checkDatabaseConnection();
    console.log("Connected to PostgreSQL via Prisma:", info);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error("Database connection check failed:", err.message);
  process.exit(1);
});
