const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");
const { AuthenticationError } = require("./errors");

function getSigningSecret() {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured in environment variables");
  }
  return JWT_SECRET;
}

function signAuthToken(user) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
      jti,
    },
    getSigningSecret(),
    {
      expiresIn: JWT_EXPIRES_IN,
    }
  );
  return { token, jti };
}

function verifyAuthToken(token) {
  try {
    return jwt.verify(token, getSigningSecret());
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AuthenticationError("Session token has expired");
    }
    throw new AuthenticationError("Invalid authentication token");
  }
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
};
