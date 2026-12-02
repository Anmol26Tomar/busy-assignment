const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const partsController = require("./parts.controller");
const {
  partIdParamSchema,
  createPartSchema,
  restockPartSchema,
  listPartsQuerySchema,
} = require("./parts.schema");

const router = express.Router();

router.use(authenticate);

router.get("/", validate({ query: listPartsQuerySchema }), partsController.listParts);
router.post(
  "/",
  requireFleetManager,
  validate({ body: createPartSchema }),
  partsController.createPart
);
router.patch(
  "/:id/restock",
  requireFleetManager,
  validate({ params: partIdParamSchema, body: restockPartSchema }),
  partsController.restockPart
);

module.exports = router;
