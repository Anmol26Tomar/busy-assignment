const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const vehiclesService = require("./vehicles.service");

const createVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehiclesService.createVehicle(req.body, req.user.id);
  return sendSuccess(
    res,
    { vehicle },
    { statusCode: 201, message: "Vehicle created successfully" }
  );
});

const listVehicles = asyncHandler(async (req, res) => {
  const { vehicles, meta } = await vehiclesService.listVehicles(
    req.validatedQuery || {},
    req.user
  );
  return sendSuccess(res, { vehicles }, { meta });
});

const getVehicleById = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const vehicle = await vehiclesService.getVehicleById(id, req.user);
  return sendSuccess(res, { vehicle });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const vehicle = await vehiclesService.updateVehicle(id, req.body, req.user.id);
  return sendSuccess(res, { vehicle }, { message: "Vehicle updated successfully" });
});

const archiveVehicle = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const vehicle = await vehiclesService.archiveVehicle(id);
  return sendSuccess(res, { vehicle }, { message: "Vehicle archived successfully" });
});

const restoreVehicle = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const vehicle = await vehiclesService.restoreVehicle(id);
  return sendSuccess(res, { vehicle }, { message: "Vehicle restored successfully" });
});

const deleteVehicle = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  await vehiclesService.deleteVehicle(id);
  return sendSuccess(res, null, { message: "Vehicle deleted successfully" });
});

module.exports = {
  createVehicle,
  listVehicles,
  getVehicleById,
  updateVehicle,
  archiveVehicle,
  restoreVehicle,
  deleteVehicle,
};
