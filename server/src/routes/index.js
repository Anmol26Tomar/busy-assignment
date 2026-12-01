const express = require("express");
const { checkDatabaseConnection } = require("../db/prisma");
const { authenticate } = require("../middleware/auth");
const { requireFleetManager } = require("../middleware/rbac");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");
const authRoutes = require("../modules/auth/auth.routes");
const vehiclesRoutes = require("../modules/vehicles/vehicles.routes");
const servicesRoutes = require("../modules/services/services.routes");
const alertsRoutes = require("../modules/alerts/alerts.routes");
const dashboardRoutes = require("../modules/dashboard/dashboard.routes");
const { evaluateFleetMaintenance } = require("../modules/maintenance/maintenance.engine");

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
router.use("/services", servicesRoutes);
router.use("/alerts", alertsRoutes);
router.use("/dashboard", dashboardRoutes);

router.post(
  "/maintenance/evaluate",
  authenticate,
  requireFleetManager,
  asyncHandler(async (req, res) => {
    const summary = await evaluateFleetMaintenance(req.user.id);
    return sendSuccess(res, summary, {
      message: "Fleet maintenance evaluation completed",
    });
  })
);

module.exports = router;
