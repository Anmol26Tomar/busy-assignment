const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const fleetOpsController = require("./fleetOps.controller");
const {
  uuidParamSchema,
  assignDriverSchema,
  updateComplianceSchema,
  updateLocationSchema,
  createWarrantyRecallSchema,
  updateWarrantyStatusSchema,
  costsQuerySchema,
} = require("./fleetOps.schema");

const router = express.Router();

router.use(authenticate);

router.get("/renewals", fleetOpsController.listRenewals);
router.patch(
  "/vehicles/:id/compliance",
  requireFleetManager,
  validate({ params: uuidParamSchema, body: updateComplianceSchema }),
  fleetOpsController.updateCompliance
);
router.patch(
  "/vehicles/:id/driver",
  requireFleetManager,
  validate({ params: uuidParamSchema, body: assignDriverSchema }),
  fleetOpsController.assignDriver
);

router.get("/locations", fleetOpsController.listLocations);
router.post(
  "/vehicles/:id/location",
  validate({ params: uuidParamSchema, body: updateLocationSchema }),
  fleetOpsController.updateLocation
);

router.get(
  "/costs",
  validate({ query: costsQuerySchema }),
  fleetOpsController.getCostReport
);

router.get("/warranty-recalls", fleetOpsController.listWarrantyRecalls);
router.post(
  "/warranty-recalls",
  requireFleetManager,
  validate({ body: createWarrantyRecallSchema }),
  fleetOpsController.createWarrantyRecall
);
router.patch(
  "/warranty-recalls/:id/status",
  requireFleetManager,
  validate({ params: uuidParamSchema, body: updateWarrantyStatusSchema }),
  fleetOpsController.updateWarrantyStatus
);

module.exports = router;
