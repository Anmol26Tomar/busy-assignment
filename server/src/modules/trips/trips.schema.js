const { z } = require("zod");
const {
  humanNameSchema,
  indianMobileOptionalSchema,
} = require("../../utils/validators");

const tripIdParamSchema = z.object({
  id: z.string().uuid("Invalid trip ID format"),
});

const createTripSchema = z
  .object({
    vehicleId: z.string().uuid("Valid vehicle ID is required"),
    driverName: humanNameSchema("Driver name"),
    driverPhone: indianMobileOptionalSchema,
    origin: z.string().trim().min(2, "Origin is required").max(120),
    destination: z.string().trim().min(2, "Destination is required").max(120),
    startOdometer: z.coerce.number().int("Start odometer must be a whole number").min(0),
    endOdometer: z.coerce.number().int("End odometer must be a whole number").min(0),
    tripDate: z.coerce.date().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => data.endOdometer > data.startOdometer, {
    message: "End odometer must be greater than start odometer",
    path: ["endOdometer"],
  });

const listTripsQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  tripIdParamSchema,
  createTripSchema,
  listTripsQuerySchema,
};
