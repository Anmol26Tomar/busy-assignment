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

module.exports = {
  loadEnv,
  DATABASE_URL: process.env.DATABASE_URL || "",
  DIRECT_URL: process.env.DIRECT_URL || "",
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 4000),
};
