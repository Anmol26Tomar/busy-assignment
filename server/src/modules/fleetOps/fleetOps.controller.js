const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const fleetOpsService = require("./fleetOps.service");

const listRenewals = asyncHandler(async (req, res) => {
  const data = await fleetOpsService.listRenewalReminders(req.user);
  return sendSuccess(res, data);
});

const updateCompliance = asyncHandler(async (req, res) => {
  const vehicle = await fleetOpsService.updateCompliance(req.params.id, req.body);
  return sendSuccess(res, { vehicle }, { message: "Compliance & warranty dates updated" });
});

const assignDriver = asyncHandler(async (req, res) => {
  const vehicle = await fleetOpsService.assignDriver(req.params.id, req.body);
  return sendSuccess(res, { vehicle }, { message: "Driver assignment updated" });
});

const listLocations = asyncHandler(async (req, res) => {
  const data = await fleetOpsService.listLocations(req.user);
  return sendSuccess(res, data);
});

const updateLocation = asyncHandler(async (req, res) => {
  const vehicle = await fleetOpsService.updateLocation(req.params.id, req.body, req.user);
  return sendSuccess(res, { vehicle }, { message: "Vehicle GPS location updated" });
});

const getCostReport = asyncHandler(async (req, res) => {
  const data = await fleetOpsService.getCostReport(req.validatedQuery || {}, req.user);
  return sendSuccess(res, data);
});

const listWarrantyRecalls = asyncHandler(async (req, res) => {
  const data = await fleetOpsService.listWarrantyRecalls(req.user);
  return sendSuccess(res, data);
});

const createWarrantyRecall = asyncHandler(async (req, res) => {
  const record = await fleetOpsService.createWarrantyRecall(req.body);
  return sendSuccess(res, { record }, { statusCode: 201, message: "Warranty/Recall entry recorded" });
});

const updateWarrantyStatus = asyncHandler(async (req, res) => {
  const record = await fleetOpsService.updateWarrantyStatus(req.params.id, req.body);
  return sendSuccess(res, { record }, { message: "Warranty/Recall status updated" });
});

module.exports = {
  listRenewals,
  updateCompliance,
  assignDriver,
  listLocations,
  updateLocation,
  getCostReport,
  listWarrantyRecalls,
  createWarrantyRecall,
  updateWarrantyStatus,
};
