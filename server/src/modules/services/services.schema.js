const { z } = require("zod");

const uuidSchema = z.string().uuid("Invalid UUID format");

const serviceIdParamSchema = z.object({
  id: uuidSchema,
});

const assignmentParamSchema = z.object({
  id: uuidSchema,
  technicianId: uuidSchema,
});

const createServiceSchema = z.object({
  vehicleId: uuidSchema,
  description: z
    .string()
    .trim()
    .min(3, "Service description must be at least 3 characters")
    .max(1000, "Service description must be 1000 characters or fewer"),
  scheduledDate: z.coerce.date().optional(),
  technicianIds: z.array(uuidSchema).optional(),
  note: z.string().trim().max(1000).optional(),
});

const updateServiceSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(3, "Service description must be at least 3 characters")
      .max(1000, "Service description must be 1000 characters or fewer")
      .optional(),
    scheduledDate: z.coerce.date().optional(),
    laborCostInr: z.coerce.number().min(0).max(5000000).optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .passthrough();

const transitionServiceSchema = z.object({
  status: z.enum(["DUE", "BOOKED", "IN_SERVICE", "COMPLETED"]),
  scheduledDate: z.coerce.date().optional(),
  technicianIds: z.array(uuidSchema).optional(),
  serviceDate: z.coerce.date().optional(),
  completedOdometer: z
    .number()
    .int("Completion odometer must be a whole number")
    .min(0, "Completion odometer cannot be negative")
    .optional(),
  laborCostInr: z.coerce.number().min(0).max(5000000).optional(),
  note: z.string().trim().max(1000).optional(),
});

const assignTechniciansSchema = z
  .object({
    technicianId: uuidSchema.optional(),
    technicianIds: z.array(uuidSchema).min(1).optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Boolean(data.technicianId || (data.technicianIds && data.technicianIds.length > 0)), {
    message: "Provide technicianId or a non-empty technicianIds array",
  });

const addNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Note cannot be empty")
    .max(2000, "Note must be 2000 characters or fewer"),
});

const listServicesQuerySchema = z.object({
  search: z.string().trim().optional(),
  vehicleId: uuidSchema.optional(),
  status: z.enum(["DUE", "BOOKED", "IN_SERVICE", "COMPLETED"]).optional(),
  technicianId: uuidSchema.optional(),
  overdue: z.enum(["true", "false"]).optional(),
  sortBy: z.enum(["scheduledDate", "status", "updatedAt", "createdAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  serviceIdParamSchema,
  assignmentParamSchema,
  createServiceSchema,
  updateServiceSchema,
  transitionServiceSchema,
  assignTechniciansSchema,
  addNoteSchema,
  listServicesQuerySchema,
};
