const { z } = require("zod");

const partIdParamSchema = z.object({
  id: z.string().uuid("Invalid part ID format"),
});

const servicePartParamSchema = z.object({
  id: z.string().uuid("Invalid service record ID"),
  usageId: z.string().uuid("Invalid part usage ID"),
});

const createPartSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, "SKU is required")
    .max(40)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, "Part name is required").max(120),
  category: z.string().trim().min(2, "Category is required").max(60),
  stockQty: z.coerce.number().int("Stock quantity must be a whole number").min(0),
  reorderLevel: z.coerce.number().int().min(0).default(5),
  unitCostInr: z.coerce.number().min(0).max(1000000),
  supplier: z.string().trim().max(120).nullable().optional(),
});

const restockPartSchema = z.object({
  addQty: z.coerce.number().int("Quantity adjustment must be a whole number").min(1),
  unitCostInr: z.coerce.number().min(0).max(1000000).optional(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  supplier: z.string().trim().max(120).nullable().optional(),
});

const attachServicePartSchema = z.object({
  partId: z.string().uuid("Valid part ID is required"),
  quantity: z.coerce.number().int("Quantity must be a whole number").min(1).max(1000),
});

const listPartsQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  lowStockOnly: z.enum(["true", "false"]).optional(),
});

module.exports = {
  partIdParamSchema,
  servicePartParamSchema,
  createPartSchema,
  restockPartSchema,
  attachServicePartSchema,
  listPartsQuerySchema,
};
