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
  const { token, user } = await authService.signupUser(req.body);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  return sendSuccess(
    res,
    { token, user },
    { statusCode: 201, message: "Account created successfully" }
  );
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
};
