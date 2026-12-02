const { COOKIE_NAME, NODE_ENV } = require("../../config/env");
const { asyncHandler } = require("../../utils/asyncHandler");
const { sendSuccess } = require("../../utils/response");
const authService = require("./auth.service");

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.body);
  return sendSuccess(res, { user }, { statusCode: 201, message: "User created successfully" });
});

const signup = asyncHandler(async (req, res) => {
  const result = await authService.signupUser(req.body);
  return sendSuccess(res, result, {
    statusCode: 201,
    message: "Technician registration submitted for Fleet Manager verification",
  });
});

const listPendingTechnicians = asyncHandler(async (_req, res) => {
  const users = await authService.listPendingTechnicians();
  return sendSuccess(res, { users });
});

const approveTechnician = asyncHandler(async (req, res) => {
  const user = await authService.approveTechnician(req.params.id);
  return sendSuccess(res, { user }, { message: "Technician account verified and activated" });
});

const rejectTechnician = asyncHandler(async (req, res) => {
  const user = await authService.rejectTechnician(req.params.id);
  return sendSuccess(res, { user }, { message: "Technician registration declined" });
});

const login = asyncHandler(async (req, res) => {
  const { token, user } = await authService.loginUser(req.body);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  return sendSuccess(res, { token, user }, { message: "Login successful" });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logoutSession(req.auth);
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: NODE_ENV === "production",
  });
  return sendSuccess(res, null, { message: "Logged out successfully" });
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

const listUsers = asyncHandler(async (req, res) => {
  const users = await authService.listUsers(req.validatedQuery || {});
  return sendSuccess(res, { users });
});

module.exports = {
  register,
  signup,
  login,
  logout,
  me,
  listUsers,
  listPendingTechnicians,
  approveTechnician,
  rejectTechnician,
};
