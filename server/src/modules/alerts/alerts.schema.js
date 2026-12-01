const { z } = require("zod");

const alertIdParamSchema = z.object({
  id: z.string().uuid("Invalid alert ID format"),
});

const listAlertsQuerySchema = z.object({
  includeDismissed: z.enum(["true", "false"]).default("false"),
});

module.exports = {
  alertIdParamSchema,
  listAlertsQuerySchema,
};
