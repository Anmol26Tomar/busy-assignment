const {
  PORT,
  KEEP_ALIVE_URL,
  RENDER_EXTERNAL_URL,
  KEEP_ALIVE_INTERVAL_MS,
} = require("./config/env");
const app = require("./app");
const { checkDatabaseConnection, disconnectDatabase } = require("./db/prisma");
const { resolveKeepAliveTarget, startKeepAlive } = require("./utils/keepAlive");

const keepAliveTarget = resolveKeepAliveTarget({
  keepAliveUrl: KEEP_ALIVE_URL,
  renderExternalUrl: RENDER_EXTERNAL_URL,
});
let keepAliveHandle = null;

const server = app.listen(PORT, () => {
  console.log(`Fleet Maintenance API listening on port ${PORT}`);
  checkDatabaseConnection().catch((err) => {
    console.warn("Initial Neon warmup check failed:", err.message);
  });

  if (keepAliveTarget) {
    keepAliveHandle = startKeepAlive({
      targetUrl: keepAliveTarget,
      intervalMs: KEEP_ALIVE_INTERVAL_MS,
    });
  }
});

async function shutdown(signal) {
  console.log(`${signal} received, closing server...`);
  keepAliveHandle?.stop();
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
