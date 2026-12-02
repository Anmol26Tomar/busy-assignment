const { z } = require("zod");

const fuelIdParamSchema = z.object({
  id: z.string().uuid("Invalid fuel log ID format"),
});

const createFuelSchema = z.object({
  vehicleId: z.string().uuid("Valid vehicle ID is required"),
  fillDate: z.coerce.date().optional(),
  odometer: z.coerce.number().int("Odometer must be a whole number").min(0),
  litres: z.coerce.number().positive("Fuel volume must be greater than 0").max(2000),
  costInr: z.coerce.number().min(0, "Cost cannot be negative").max(1000000),
  fuelType: z.enum(["Diesel", "Petrol", "CNG", "EV kWh"]).default("Diesel"),
  stationName: z.string().trim().max(120).nullable().optional(),
  fullTank: z.boolean().default(true),
});

const listFuelQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  fuelIdParamSchema,
  createFuelSchema,
  listFuelQuerySchema,
};
