const { z } = require("zod");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
  role: z.enum(["FLEET_MANAGER", "TECHNICIAN"]).default("TECHNICIAN"),
});

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
  role: z.enum(["FLEET_MANAGER", "TECHNICIAN"]).default("FLEET_MANAGER"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  password: z.string().min(1, "Password is required"),
});

const listUsersQuerySchema = z.object({
  role: z.enum(["FLEET_MANAGER", "TECHNICIAN"]).optional(),
});

module.exports = {
  registerSchema,
  signupSchema,
  loginSchema,
  listUsersQuerySchema,
};
