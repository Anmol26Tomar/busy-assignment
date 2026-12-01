const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");
const { DATABASE_URL, NODE_ENV } = require("../config/env");

if (!DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not configured. Copy server/.env.example to server/.env (or server/.env.local) and set your Neon PostgreSQL connection string."
  );
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: DATABASE_URL.includes("sslmode=require")
    ? { rejectUnauthorized: false }
    : undefined,
});

const adapter = new PrismaPg(pool);

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 15000,
      timeout: 25000,
    },
    log: NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (NODE_ENV !== "production") {
  globalForPrisma.__prisma = prisma;
}

async function checkDatabaseConnection() {
  const result = await prisma.$queryRaw`SELECT 1 AS ok, current_database() AS database_name`;
  return result[0];
}

async function disconnectDatabase() {
  await prisma.$disconnect();
  await pool.end();
}

module.exports = {
  prisma,
  pool,
  checkDatabaseConnection,
  disconnectDatabase,
};
