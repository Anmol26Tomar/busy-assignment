const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireAnyStaff, requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const alertsController = require("./alerts.controller");
const { alertIdParamSchema, listAlertsQuerySchema } = require("./alerts.schema");

const router = express.Router();

router.use(authenticate);

router.get(
  "/count",
  requireAnyStaff,
  alertsController.getActiveAlertCount
);

router.get(
  "/",
  requireAnyStaff,
  validate({ query: listAlertsQuerySchema }),
  alertsController.listAlerts
);

router.post(
  "/:id/dismiss",
  requireFleetManager,
  validate({ params: alertIdParamSchema }),
  alertsController.dismissAlert
);

module.exports = router;
