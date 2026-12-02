const { z } = require("zod");

const vehicleIdParamSchema = z.object({
  id: z.string().uuid("Invalid vehicle ID format"),
});

const createVehicleSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Registration number must be at least 2 characters")
    .max(32, "Registration number must be 32 characters or fewer")
    .transform((val) => val.toUpperCase()),
  make: z.string().trim().min(1, "Make is required").max(80),
  model: z.string().trim().min(1, "Model is required").max(80),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  vehicleType: z.string().trim().max(80).nullable().optional(),
  ownerName: z.string().trim().max(120).nullable().optional(),
  hubLocation: z.string().trim().max(120).nullable().optional(),
  currentOdometer: z
    .number()
    .int("Odometer reading must be a whole number")
    .min(0, "Odometer reading cannot be negative"),
  dateIntervalDays: z
    .number()
    .int("Date interval must be a whole number of days")
    .positive("Date interval must be greater than 0"),
  mileageInterval: z
    .number()
    .int("Mileage interval must be a whole number")
    .positive("Mileage interval must be greater than 0"),
  gracePeriodDays: z
    .number()
    .int("Grace period must be a whole number of days")
    .min(0, "Grace period cannot be negative")
    .default(7),
  lastServiceDate: z.coerce.date().nullable().optional(),
  lastServiceOdometer: z
    .number()
    .int("Last service odometer must be a whole number")
    .min(0, "Last service odometer cannot be negative")
    .nullable()
    .optional(),
});

const updateVehicleSchema = createVehicleSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

const listVehiclesQuerySchema = z.object({
  archived: z.enum(["false", "true", "all"]).default("false"),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  vehicleIdParamSchema,
  createVehicleSchema,
  updateVehicleSchema,
  listVehiclesQuerySchema,
};
