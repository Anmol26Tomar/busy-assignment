const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const partsService = require("./parts.service");

const listParts = asyncHandler(async (req, res) => {
  const result = await partsService.listParts(req.validatedQuery || {});
  return sendSuccess(res, result);
});

const createPart = asyncHandler(async (req, res) => {
  const part = await partsService.createPart(req.body);
  return sendSuccess(res, { part }, { statusCode: 201, message: "Inventory part added" });
});

const restockPart = asyncHandler(async (req, res) => {
  const part = await partsService.restockPart(req.params.id, req.body);
  return sendSuccess(res, { part }, { message: "Part inventory restocked" });
});

const attachPartToService = asyncHandler(async (req, res) => {
  const usage = await partsService.attachPartToService(req.params.id, req.body, req.user);
  return sendSuccess(res, { usage }, { statusCode: 201, message: "Part linked to service record" });
});

const removePartFromService = asyncHandler(async (req, res) => {
  await partsService.removePartFromService(req.params.id, req.params.usageId, req.user);
  return sendSuccess(res, null, { message: "Part usage removed and stock restored" });
});

module.exports = {
  listParts,
  createPart,
  restockPart,
  attachPartToService,
  removePartFromService,
};
