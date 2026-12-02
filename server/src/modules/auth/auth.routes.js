const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireFleetManager } = require("../../middleware/rbac");
const { validate } = require("../../middleware/validate");
const authController = require("./auth.controller");
const {
  userIdParamSchema,
  registerSchema,
  signupSchema,
  loginSchema,
  listUsersQuerySchema,
} = require("./auth.schema");

const router = express.Router();

router.post(
  "/register",
  authenticate,
  requireFleetManager,
  validate({ body: registerSchema }),
  authController.register
);

router.post("/signup", validate({ body: signupSchema }), authController.signup);

router.post("/login", validate({ body: loginSchema }), authController.login);

router.post("/logout", authenticate, authController.logout);

router.get("/me", authenticate, authController.me);

router.get(
  "/users",
  authenticate,
  requireFleetManager,
  validate({ query: listUsersQuerySchema }),
  authController.listUsers
);

router.get(
  "/pending-technicians",
  authenticate,
  requireFleetManager,
  authController.listPendingTechnicians
);

router.post(
  "/users/:id/approve",
  authenticate,
  requireFleetManager,
  validate({ params: userIdParamSchema }),
  authController.approveTechnician
);

router.post(
  "/users/:id/reject",
  authenticate,
  requireFleetManager,
  validate({ params: userIdParamSchema }),
  authController.rejectTechnician
);

module.exports = router;
