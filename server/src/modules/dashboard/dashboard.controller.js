const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const dashboardService = require("./dashboard.service");

const getDashboard = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user);
  return sendSuccess(res, summary);
});

module.exports = {
  getDashboard,
};
