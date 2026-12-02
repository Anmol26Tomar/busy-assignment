const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireAnyStaff, requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const servicesController = require("./services.controller");
const partsController = require("../parts/parts.controller");
const {
  servicePartParamSchema,
  attachServicePartSchema,
} = require("../parts/parts.schema");
const {
  serviceIdParamSchema,
  assignmentParamSchema,
  createServiceSchema,
  updateServiceSchema,
  transitionServiceSchema,
  assignTechniciansSchema,
  addNoteSchema,
  listServicesQuerySchema,
} = require("./services.schema");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  requireAnyStaff,
  validate({ query: listServicesQuerySchema }),
  servicesController.listServiceRecords
);

router.get(
  "/assigned",
  requireAnyStaff,
  validate({ query: listServicesQuerySchema }),
  servicesController.listAssignedServiceRecords
);

router.get(
  "/export",
  requireFleetManager,
  servicesController.exportServiceHistory
);

router.post(
  "/",
  requireFleetManager,
  validate({ body: createServiceSchema }),
  servicesController.createServiceRecord
);

router.get(
  "/:id",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema }),
  servicesController.getServiceRecordById
);

router.patch(
  "/:id",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema, body: updateServiceSchema }),
  servicesController.updateServiceRecord
);

router.post(
  "/:id/transition",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema, body: transitionServiceSchema }),
  servicesController.transitionServiceStatus
);

router.post(
  "/:id/assignments",
  requireFleetManager,
  validate({ params: serviceIdParamSchema, body: assignTechniciansSchema }),
  servicesController.assignTechnicians
);

router.delete(
  "/:id/assignments/:technicianId",
  requireFleetManager,
  validate({ params: assignmentParamSchema }),
  servicesController.unassignTechnician
);

router.get(
  "/:id/timeline",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema }),
  servicesController.getServiceTimeline
);

router.post(
  "/:id/notes",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema, body: addNoteSchema }),
  servicesController.addServiceNote
);

router.post(
  "/:id/parts",
  requireAnyStaff,
  validate({ params: serviceIdParamSchema, body: attachServicePartSchema }),
  partsController.attachPartToService
);

router.delete(
  "/:id/parts/:usageId",
  requireAnyStaff,
  validate({ params: servicePartParamSchema }),
  partsController.removePartFromService
);

module.exports = router;
