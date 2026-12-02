const { COOKIE_NAME } = require("../config/env");
const { prisma } = require("../db/prisma");
const { AuthenticationError, AuthorizationError } = require("../utils/errors");
const { verifyAuthToken } = require("../utils/jwt");
const { asyncHandler } = require("../utils/asyncHandler");

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }

  return null;
}

const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AuthenticationError("Authentication token is required");
  }

  const payload = verifyAuthToken(token);
  if (!payload.sub || !payload.jti) {
    throw new AuthenticationError("Invalid authentication token payload");
  }

  const revoked = await prisma.revokedToken.findUnique({
    where: { jti: payload.jti },
    select: { id: true },
  });
  if (revoked) {
    throw new AuthenticationError("Session has been logged out or invalidated");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      employeeId: true,
      phone: true,
      specialty: true,
      experienceYears: true,
      availability: true,
      location: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AuthenticationError("Authenticated user no longer exists");
  }

  if (user.status !== "APPROVED") {
    throw new AuthorizationError("Account is pending Fleet Manager verification or has been declined");
  }

  req.user = user;
  req.auth = {
    jti: payload.jti,
    exp: payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };

  next();
});

module.exports = { authenticate, extractToken };
