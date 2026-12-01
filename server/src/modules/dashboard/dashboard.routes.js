const express = require("express");
const { authenticate } = require("../../middleware/auth");
const { requireAnyStaff } = require("../../middleware/rbac");
const dashboardController = require("./dashboard.controller");

const router = express.Router();

router.use(authenticate);

router.get("/", requireAnyStaff, dashboardController.getDashboard);

module.exports = router;
