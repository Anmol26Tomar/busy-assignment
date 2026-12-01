const { ValidationError } = require("../utils/errors");

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join(".") || "root",
    message: issue.message,
  }));
}

function validate({ body, query, params } = {}) {
  return function validateMiddleware(req, _res, next) {
    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        return next(
          new ValidationError("Invalid route parameters", formatZodIssues(result.error.issues))
        );
      }
      req.validatedParams = result.data;
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        return next(
          new ValidationError("Invalid query parameters", formatZodIssues(result.error.issues))
        );
      }
      req.validatedQuery = result.data;
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        return next(
          new ValidationError("Invalid request body", formatZodIssues(result.error.issues))
        );
      }
      req.body = result.data;
    }

    return next();
  };
}

module.exports = { validate };
