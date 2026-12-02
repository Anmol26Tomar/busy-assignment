const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { validate } = require("../../middleware/validate");
const inspectionsController = require("./inspections.controller");
const {
  createInspectionSchema,
  listInspectionsQuerySchema,
} = require("./inspections.schema");

const router = express.Router();

router.use(authenticate);

router.get("/", validate({ query: listInspectionsQuerySchema }), inspectionsController.listInspections);
router.post("/", validate({ body: createInspectionSchema }), inspectionsController.createInspection);

module.exports = router;
