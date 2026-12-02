const { z } = require("zod");
const {
  humanNameSchema,
  indianMobileRequiredSchema,
  strongPasswordSchema,
} = require("../../utils/validators");

const userIdParamSchema = z.object({
  id: z.string().uuid("Invalid user ID format"),
});

const registerSchema = z.object({
  name: humanNameSchema("Name"),
  email: z.string().trim().toLowerCase().email("Valid email address is required").max(120),
  password: strongPasswordSchema,
  role: z.enum(["FLEET_MANAGER", "TECHNICIAN"]).default("TECHNICIAN"),
});

const signupSchema = z
  .object({
    name: humanNameSchema("Full name"),
    email: z.string().trim().toLowerCase().email("Valid email address is required").max(120),
    password: strongPasswordSchema,
    phone: indianMobileRequiredSchema,
    specialty: z
      .string()
      .trim()
      .min(2, "Trade specialty must be at least 2 characters")
      .max(100, "Trade specialty must be 100 characters or fewer")
      .regex(/[A-Za-z]{2,}/, "Enter a descriptive trade specialty"),
    experienceYears: z.coerce
      .number({ invalid_type_error: "Experience must be a valid number of years" })
      .int("Experience must be a whole number of years")
      .min(0, "Experience cannot be negative")
      .max(50, "Experience must be 50 years or fewer"),
    location: z
      .string()
      .trim()
      .min(2, "Service hub / city is required")
      .max(100, "Service hub must be 100 characters or fewer")
      .regex(/[A-Za-z]{2,}/, "Enter a valid hub or city name"),
    role: z.string().optional(),
  })
  .refine((data) => !data.role || data.role === "TECHNICIAN", {
    message: "Public signup is restricted to Technician accounts only",
    path: ["role"],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email address is required").max(120),
  password: z.string().min(1, "Password is required"),
});

const listUsersQuerySchema = z.object({
  role: z.enum(["FLEET_MANAGER", "TECHNICIAN"]).optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
});

module.exports = {
  userIdParamSchema,
  registerSchema,
  signupSchema,
  loginSchema,
  listUsersQuerySchema,
};
