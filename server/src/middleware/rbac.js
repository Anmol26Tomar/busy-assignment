const { AuthorizationError, AuthenticationError } = require("../utils/errors");

function requireRole(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(new AuthenticationError("Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AuthorizationError(
          `Role '${req.user.role}' is not permitted to perform this action`
        )
      );
    }

    return next();
  };
}

const requireFleetManager = requireRole("FLEET_MANAGER");
const requireAnyStaff = requireRole("FLEET_MANAGER", "TECHNICIAN");

module.exports = {
  requireRole,
  requireFleetManager,
  requireAnyStaff,
};
