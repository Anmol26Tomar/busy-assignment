class AppError extends Error {
  constructor(message, { statusCode = 500, code = "INTERNAL_SERVER_ERROR", details = undefined } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message = "Request validation failed", details = undefined) {
    super(message, { statusCode: 400, code: "VALIDATION_ERROR", details });
  }
}

class BadRequestError extends AppError {
  constructor(message = "Invalid request", details = undefined) {
    super(message, { statusCode: 400, code: "BAD_REQUEST", details });
  }
}

class AuthenticationError extends AppError {
  constructor(message = "Authentication required") {
    super(message, { statusCode: 401, code: "UNAUTHORIZED" });
  }
}

class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, { statusCode: 403, code: "FORBIDDEN" });
  }
}

class NotFoundError extends AppError {
  constructor(message = "Requested resource was not found") {
    super(message, { statusCode: 404, code: "NOT_FOUND" });
  }
}

class ConflictError extends AppError {
  constructor(message = "Resource conflict", details = undefined) {
    super(message, { statusCode: 409, code: "CONFLICT", details });
  }
}

module.exports = {
  AppError,
  ValidationError,
  BadRequestError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
};
