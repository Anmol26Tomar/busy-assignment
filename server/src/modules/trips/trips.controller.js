const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const tripsService = require("./trips.service");

const listTrips = asyncHandler(async (req, res) => {
  const result = await tripsService.listTrips(req.validatedQuery || {}, req.user);
  return sendSuccess(res, result);
});

const createTrip = asyncHandler(async (req, res) => {
  const trip = await tripsService.createTrip(req.body, req.user);
  return sendSuccess(res, { trip }, { statusCode: 201, message: "Trip log recorded" });
});

const deleteTrip = asyncHandler(async (req, res) => {
  await tripsService.deleteTrip(req.params.id);
  return sendSuccess(res, null, { message: "Trip log removed" });
});

module.exports = {
  listTrips,
  createTrip,
  deleteTrip,
};
