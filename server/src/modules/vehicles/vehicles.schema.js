const { z } = require("zod");
const {
  humanNameOptionalSchema,
  indianMobileOptionalSchema,
  indianRegistrationSchema,
} = require("../../utils/validators");

const vehicleIdParamSchema = z.object({
  id: z.string().uuid("Invalid vehicle ID format"),
});

const maxVehicleYear = new Date().getFullYear() + 1;

const baseVehicleSchema = z.object({
  registrationNumber: indianRegistrationSchema,
  make: z.string().trim().min(1, "Make is required").max(80),
  model: z.string().trim().min(1, "Model is required").max(80),
  year: z
    .number()
    .int("Model year must be a whole number")
    .min(1980, "Model year must be 1980 or later")
    .max(maxVehicleYear, `Model year cannot exceed ${maxVehicleYear}`)
    .nullable()
    .optional(),
  vehicleType: z.string().trim().max(80).nullable().optional(),
  ownerName: z.string().trim().max(120).nullable().optional(),
  hubLocation: z.string().trim().max(120).nullable().optional(),
  currentOdometer: z
    .number()
    .int("Odometer reading must be a whole number")
    .min(0, "Odometer reading cannot be negative")
    .max(5000000, "Odometer reading is out of range"),
  dateIntervalDays: z
    .number()
    .int("Date interval must be a whole number of days")
    .positive("Date interval must be greater than 0")
    .max(730, "Date interval cannot exceed 730 days"),
  mileageInterval: z
    .number()
    .int("Mileage interval must be a whole number")
    .min(100, "Mileage interval must be at least 100 km")
    .max(200000, "Mileage interval cannot exceed 200,000 km"),
  gracePeriodDays: z
    .number()
    .int("Grace period must be a whole number of days")
    .min(0, "Grace period cannot be negative")
    .max(90, "Grace period cannot exceed 90 days")
    .default(7),
  lastServiceDate: z.coerce.date().nullable().optional(),
  lastServiceOdometer: z
    .number()
    .int("Last service odometer must be a whole number")
    .min(0, "Last service odometer cannot be negative")
    .nullable()
    .optional(),
  assignedDriverName: humanNameOptionalSchema,
  assignedDriverPhone: indianMobileOptionalSchema,
  assignedDriverLicense: z.string().trim().max(40).nullable().optional(),
  insuranceProvider: z.string().trim().max(120).nullable().optional(),
  insurancePolicyNumber: z.string().trim().max(64).nullable().optional(),
  insuranceExpiryDate: z.coerce.date().nullable().optional(),
  registrationExpiryDate: z.coerce.date().nullable().optional(),
  pucExpiryDate: z.coerce.date().nullable().optional(),
  warrantyProvider: z.string().trim().max(120).nullable().optional(),
  warrantyExpiryDate: z.coerce.date().nullable().optional(),
  warrantyExpiryOdometer: z.number().int().min(0).max(5000000).nullable().optional(),
});

const createVehicleSchema = baseVehicleSchema.refine(
  (data) =>
    data.lastServiceOdometer == null || data.lastServiceOdometer <= data.currentOdometer,
  {
    message: "Last service odometer cannot exceed current odometer",
    path: ["lastServiceOdometer"],
  }
);

const updateVehicleSchema = baseVehicleSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  })
  .refine(
    (data) =>
      data.lastServiceOdometer == null ||
      data.currentOdometer == null ||
      data.lastServiceOdometer <= data.currentOdometer,
    {
      message: "Last service odometer cannot exceed current odometer",
      path: ["lastServiceOdometer"],
    }
  );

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
