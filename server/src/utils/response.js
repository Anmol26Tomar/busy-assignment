function sendSuccess(res, data = null, { statusCode = 200, message = undefined, meta = undefined } = {}) {
  const payload = {
    success: true,
    ...(message ? { message } : {}),
    data,
    ...(meta ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, code = "INTERNAL_SERVER_ERROR", message = "Internal server error", details = undefined } = {}) {
  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
};
