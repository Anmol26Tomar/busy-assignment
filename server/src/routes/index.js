const express = require("express");
const { checkDatabaseConnection } = require("../db/prisma");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");
const authRoutes = require("../modules/auth/auth.routes");
const vehiclesRoutes = require("../modules/vehicles/vehicles.routes");

const router = express.Router();

router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    const db = await checkDatabaseConnection();
    return sendSuccess(res, {
      status: "ok",
      database: db.database_name,
      timestamp: new Date().toISOString(),
    });
  })
);

router.use("/auth", authRoutes);
router.use("/vehicles", vehiclesRoutes);

module.exports = router;
