const { z } = require("zod");
const {
  humanNameOptionalSchema,
  indianMobileOptionalSchema,
} = require("../../utils/validators");

const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid ID format"),
});

const assignDriverSchema = z.object({
  assignedDriverName: humanNameOptionalSchema,
  assignedDriverPhone: indianMobileOptionalSchema,
  assignedDriverLicense: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .refine(
      (val) => !val || /^[A-Z0-9 -]{6,40}$/i.test(val),
      "Driving license must be 6–40 alphanumeric characters"
    ),
});

const updateComplianceSchema = z.object({
  insuranceProvider: z.string().trim().max(120).nullable().optional(),
  insurancePolicyNumber: z.string().trim().max(80).nullable().optional(),
  insuranceExpiryDate: z.coerce.date().nullable().optional(),
  registrationExpiryDate: z.coerce.date().nullable().optional(),
  pucExpiryDate: z.coerce.date().nullable().optional(),
  warrantyProvider: z.string().trim().max(120).nullable().optional(),
  warrantyExpiryDate: z.coerce.date().nullable().optional(),
  warrantyExpiryOdometer: z.coerce.number().int().min(0).max(5000000).nullable().optional(),
});

const updateLocationSchema = z.object({
  currentLat: z.coerce.number().min(-90, "Latitude must be >= -90").max(90, "Latitude must be <= 90"),
  currentLng: z.coerce.number().min(-180, "Longitude must be >= -180").max(180, "Longitude must be <= 180"),
  lastLocationName: z.string().trim().min(2, "Location label is required").max(160),
  trackingStatus: z.enum(["Moving", "Parked at Hub", "In Service Bay", "Idle"]).default("Moving"),
});

const createWarrantyRecallSchema = z.object({
  vehicleId: z.string().uuid("Valid vehicle ID is required"),
  recordType: z.enum(["WARRANTY_CLAIM", "MANUFACTURER_RECALL"]).default("WARRANTY_CLAIM"),
  title: z.string().trim().min(3, "Title is required").max(160),
  referenceNumber: z
    .string()
    .trim()
    .min(2, "Reference number is required")
    .max(60)
    .regex(/^[A-Z0-9/_-]{2,60}$/i, "Reference number must be alphanumeric"),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "EXPIRED"]).default("OPEN"),
  expiresAt: z.coerce.date().nullable().optional(),
  odometerLimit: z.coerce.number().int().min(0).max(5000000).nullable().optional(),
  coverageNotes: z.string().trim().max(500).nullable().optional(),
});

const updateWarrantyStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "EXPIRED"]),
  coverageNotes: z.string().trim().max(500).nullable().optional(),
});

const costsQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  months: z.coerce.number().int().min(1).max(12).default(6),
});

module.exports = {
  uuidParamSchema,
  assignDriverSchema,
  updateComplianceSchema,
  updateLocationSchema,
  createWarrantyRecallSchema,
  updateWarrantyStatusSchema,
  costsQuerySchema,
};
