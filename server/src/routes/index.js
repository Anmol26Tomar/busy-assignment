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
const tripsRoutes = require("../modules/trips/trips.routes");
const fuelRoutes = require("../modules/fuel/fuel.routes");
const partsRoutes = require("../modules/parts/parts.routes");
const inspectionsRoutes = require("../modules/inspections/inspections.routes");
const fleetOpsRoutes = require("../modules/fleetOps/fleetOps.routes");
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
router.use("/trips", tripsRoutes);
router.use("/fuel", fuelRoutes);
router.use("/parts", partsRoutes);
router.use("/inspections", inspectionsRoutes);
router.use("/fleet-ops", fleetOpsRoutes);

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
