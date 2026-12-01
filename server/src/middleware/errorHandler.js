const { Prisma } = require("@prisma/client");
const { NODE_ENV } = require("../config/env");
const { AppError, NotFoundError } = require("../utils/errors");
const { sendError } = require("../utils/response");

function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

function mapPrismaError(err) {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }

  switch (err.code) {
    case "P2002": {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "field";
      return {
        statusCode: 409,
        code: "CONFLICT",
        message: `A record with that ${target} already exists`,
      };
    }
    case "P2025":
      return {
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Requested record was not found",
      };
    case "P2003":
      return {
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "Referenced resource does not exist or cannot be removed while referenced",
      };
    case "P2000":
      return {
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "Provided value is too long for target column",
      };
    default:
      return null;
  }
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return sendError(res, {
      statusCode: 400,
      code: "INVALID_JSON",
      message: "Malformed JSON request body",
    });
  }

  if (err && err.name === "MulterError") {
    return sendError(res, {
      statusCode: 400,
      code: "FILE_UPLOAD_ERROR",
      message: err.message || "Invalid file upload",
    });
  }

  const prismaMapped = mapPrismaError(err);
  if (prismaMapped) {
    return sendError(res, prismaMapped);
  }

  if (NODE_ENV !== "test") {
    console.error("Unhandled server error:", err);
  }

  return sendError(res, {
    statusCode: 500,
    code: "INTERNAL_SERVER_ERROR",
    message:
      NODE_ENV === "production"
        ? "An unexpected server error occurred"
        : err.message || "An unexpected server error occurred",
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
