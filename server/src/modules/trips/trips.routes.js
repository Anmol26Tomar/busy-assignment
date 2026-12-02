const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const tripsController = require("./trips.controller");
const {
  tripIdParamSchema,
  createTripSchema,
  listTripsQuerySchema,
} = require("./trips.schema");

const router = express.Router();

router.use(authenticate);

router.get("/", validate({ query: listTripsQuerySchema }), tripsController.listTrips);
router.post("/", validate({ body: createTripSchema }), tripsController.createTrip);
router.delete(
  "/:id",
  requireFleetManager,
  validate({ params: tripIdParamSchema }),
  tripsController.deleteTrip
);

module.exports = router;
