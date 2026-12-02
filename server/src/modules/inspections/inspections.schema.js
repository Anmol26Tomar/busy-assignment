const { z } = require("zod");

const checklistItemSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  status: z.enum(["PASS", "WARN", "FAIL"]),
  remark: z.string().trim().max(240).optional().default(""),
});

const createInspectionSchema = z.object({
  vehicleId: z.string().uuid("Valid vehicle ID is required"),
  serviceRecordId: z.string().uuid().nullable().optional(),
  inspectionType: z.enum(["PRE_TRIP", "BAY_SAFETY", "POST_SERVICE"]).default("PRE_TRIP"),
  odometer: z.coerce.number().int("Odometer must be a whole number").min(0),
  items: z.array(checklistItemSchema).min(1, "At least one checklist item is required"),
  notes: z.string().trim().max(500).nullable().optional(),
  inspectedAt: z.coerce.date().optional(),
});

const listInspectionsQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  serviceRecordId: z.string().uuid().optional(),
  overallStatus: z.enum(["PASS", "NEEDS_ATTENTION", "FAIL"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  createInspectionSchema,
  listInspectionsQuerySchema,
};
