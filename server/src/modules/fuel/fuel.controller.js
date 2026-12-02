const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const fuelService = require("./fuel.service");

const listFuelLogs = asyncHandler(async (req, res) => {
  const result = await fuelService.listFuelLogs(req.validatedQuery || {}, req.user);
  return sendSuccess(res, result);
});

const createFuelLog = asyncHandler(async (req, res) => {
  const fuelLog = await fuelService.createFuelLog(req.body, req.user);
  return sendSuccess(res, { fuelLog }, { statusCode: 201, message: "Fuel entry logged" });
});

const deleteFuelLog = asyncHandler(async (req, res) => {
  await fuelService.deleteFuelLog(req.params.id);
  return sendSuccess(res, null, { message: "Fuel entry removed" });
});

module.exports = {
  listFuelLogs,
  createFuelLog,
  deleteFuelLog,
};
