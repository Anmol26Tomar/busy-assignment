const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");
const { DATABASE_URL, NODE_ENV } = require("../config/env");

if (!DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not configured. Copy server/.env.example to server/.env (or server/.env.local) and set your Neon PostgreSQL connection string."
  );
}

const TRANSIENT_PRISMA_CODES = new Set(["P1001", "P1002", "P1017", "P2024"]);
const TRANSIENT_PG_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "ENOTFOUND",
  "57P01",
  "08001",
  "08003",
  "08006",
]);

function isTransientDatabaseError(err) {
  if (!err) return false;
  if (TRANSIENT_PRISMA_CODES.has(err.code) || TRANSIENT_PG_CODES.has(err.code)) {
    return true;
  }
  const msg = String(err.message || "").toLowerCase();
  return (
    msg.includes("can't reach database server") ||
    msg.includes("connection terminated") ||
    msg.includes("connection timeout") ||
    msg.includes("server has closed the connection") ||
    msg.includes("client network socket disconnected") ||
    msg.includes("tls connection") ||
    msg.includes("connection ended unexpectedly") ||
    msg.includes("socket closed") ||
    msg.includes("timeout exceeded") ||
    msg.includes("timed out") ||
    msg.includes("socket hang up") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout")
  );
}

async function withDatabaseRetry(operation, { retries = 3, baseDelayMs = 250 } = {}) {
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await operation();
    } catch (err) {
      if (attempt >= retries || !isTransientDatabaseError(err)) {
        throw err;
      }
      attempt += 1;
      const delayMs = baseDelayMs * attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 15000,
  connectionTimeoutMillis: 15000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  ssl: DATABASE_URL.includes("sslmode=require")
    ? { rejectUnauthorized: false }
    : undefined,
});

pool.on("error", (err) => {
  if (NODE_ENV !== "test") {
    console.warn("Idle Neon PostgreSQL pool client reset:", err.message);
  }
});

const adapter = new PrismaPg(pool);

const globalForPrisma = globalThis;

function createPrismaClient() {
  const base = new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 15000,
      timeout: 25000,
    },
    log: NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          return withDatabaseRetry(() => query(args));
        },
      },
    },
  });
}

const prisma = globalForPrisma.__prisma || createPrismaClient();

if (NODE_ENV !== "production") {
  globalForPrisma.__prisma = prisma;
}

async function checkDatabaseConnection() {
  return withDatabaseRetry(async () => {
    const result = await prisma.$queryRaw`SELECT 1 AS ok, current_database() AS database_name`;
    return result[0];
  });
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
  isTransientDatabaseError,
  withDatabaseRetry,
};
