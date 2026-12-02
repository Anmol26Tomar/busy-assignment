const { PORT } = require("./config/env");
const app = require("./app");
const { checkDatabaseConnection, disconnectDatabase } = require("./db/prisma");

const server = app.listen(PORT, () => {
  console.log(`Fleet Maintenance API listening on port ${PORT}`);
  checkDatabaseConnection().catch((err) => {
    console.warn("Initial Neon warmup check failed:", err.message);
  });
});

async function shutdown(signal) {
  console.log(`${signal} received, closing server...`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
