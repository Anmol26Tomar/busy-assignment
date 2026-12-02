const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const fuelController = require("./fuel.controller");
const {
  fuelIdParamSchema,
  createFuelSchema,
  listFuelQuerySchema,
} = require("./fuel.schema");

const router = express.Router();

router.use(authenticate);

router.get("/", validate({ query: listFuelQuerySchema }), fuelController.listFuelLogs);
router.post("/", validate({ body: createFuelSchema }), fuelController.createFuelLog);
router.delete(
  "/:id",
  requireFleetManager,
  validate({ params: fuelIdParamSchema }),
  fuelController.deleteFuelLog
);

module.exports = router;
