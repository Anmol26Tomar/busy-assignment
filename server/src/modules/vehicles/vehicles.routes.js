const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireAnyStaff, requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const vehiclesController = require("./vehicles.controller");
const servicesController = require("../services/services.controller");
const { listServicesQuerySchema } = require("../services/services.schema");
const {
  vehicleIdParamSchema,
  createVehicleSchema,
  updateVehicleSchema,
  listVehiclesQuerySchema,
} = require("./vehicles.schema");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  requireAnyStaff,
  validate({ query: listVehiclesQuerySchema }),
  vehiclesController.listVehicles
);

router.post(
  "/",
  requireFleetManager,
  validate({ body: createVehicleSchema }),
  vehiclesController.createVehicle
);

router.get(
  "/:id/services",
  requireAnyStaff,
  validate({ params: vehicleIdParamSchema, query: listServicesQuerySchema }),
  servicesController.getVehicleServiceHistory
);

router.get(
  "/:id",
  requireAnyStaff,
  validate({ params: vehicleIdParamSchema }),
  vehiclesController.getVehicleById
);

router.patch(
  "/:id",
  requireFleetManager,
  validate({ params: vehicleIdParamSchema, body: updateVehicleSchema }),
  vehiclesController.updateVehicle
);

router.post(
  "/:id/archive",
  requireFleetManager,
  validate({ params: vehicleIdParamSchema }),
  vehiclesController.archiveVehicle
);

router.post(
  "/:id/restore",
  requireFleetManager,
  validate({ params: vehicleIdParamSchema }),
  vehiclesController.restoreVehicle
);

router.delete(
  "/:id",
  requireFleetManager,
  validate({ params: vehicleIdParamSchema }),
  vehiclesController.deleteVehicle
);

module.exports = router;
