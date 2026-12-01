const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const alertsService = require("./alerts.service");

const listAlerts = asyncHandler(async (req, res) => {
  const alerts = await alertsService.listAlerts(req.validatedQuery || {}, req.user);
  return sendSuccess(res, { alerts });
});

const getActiveAlertCount = asyncHandler(async (req, res) => {
  const data = await alertsService.getActiveAlertCount(req.user);
  return sendSuccess(res, data);
});

const dismissAlert = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const alert = await alertsService.dismissAlert(id, req.user);
  return sendSuccess(
    res,
    { alert },
    { message: "Overdue alert dismissed for this maintenance cycle" }
  );
});

module.exports = {
  listAlerts,
  getActiveAlertCount,
  dismissAlert,
};
