const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const inspectionsService = require("./inspections.service");

const listInspections = asyncHandler(async (req, res) => {
  const result = await inspectionsService.listInspections(req.validatedQuery || {}, req.user);
  return sendSuccess(res, result);
});

const createInspection = asyncHandler(async (req, res) => {
  const inspection = await inspectionsService.createInspection(req.body, req.user);
  return sendSuccess(
    res,
    { inspection },
    { statusCode: 201, message: "Vehicle inspection recorded" }
  );
});

module.exports = {
  listInspections,
  createInspection,
};
