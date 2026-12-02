const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const serverRoot = path.resolve(__dirname, "../..");

function loadEnv() {
  const envLocalPath = path.join(serverRoot, ".env.local");
  const envPath = path.join(serverRoot, ".env");

  if (fs.existsSync(envLocalPath)) {
    dotenv.config({ path: envLocalPath });
  }
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

loadEnv();

const NODE_ENV = process.env.NODE_ENV || "development";
const JWT_SECRET = process.env.JWT_SECRET || "";

if (!JWT_SECRET && NODE_ENV === "production") {
  throw new Error("JWT_SECRET environment variable must be set in production.");
}

module.exports = {
  loadEnv,
  DATABASE_URL: process.env.DATABASE_URL || "",
  DIRECT_URL: process.env.DIRECT_URL || "",
  NODE_ENV,
  PORT: Number(process.env.PORT || 4000),
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  COOKIE_NAME: "fleet_token",
  RENDER_EXTERNAL_URL: process.env.RENDER_EXTERNAL_URL || "",
  KEEP_ALIVE_URL: process.env.KEEP_ALIVE_URL || "",
  KEEP_ALIVE_INTERVAL_MS:
    Number(process.env.KEEP_ALIVE_INTERVAL_MINUTES || 14) * 60 * 1000,
};
