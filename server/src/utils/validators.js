const { z } = require("zod");

/**
 * Parses and normalizes an Indian 10-digit mobile number with fixed +91 code.
 * Accepts "9860122419" or "+91 98601 22419" and rejects non-+91 codes or != 10 digits.
 */
function normalizeIndianMobile(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("+") && !/^\+91(?:[\s-]|$)/.test(trimmed)) {
    return null;
  }

  const withoutPrefix = trimmed.replace(/^\+91[\s-]*/, "");
  const digits = withoutPrefix.replace(/[\s-]/g, "");
  if (!/^\d{10}$/.test(digits)) {
    return null;
  }

  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

const indianMobileRequiredSchema = z
  .string({ required_error: "Mobile number is required" })
  .trim()
  .refine((val) => normalizeIndianMobile(val) !== null, {
    message: "Enter a valid 10-digit mobile number (country code is fixed at +91)",
  })
  .transform((val) => normalizeIndianMobile(val));

const indianMobileOptionalSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .refine((val) => !val || normalizeIndianMobile(val) !== null, {
    message: "Enter a valid 10-digit mobile number (country code is fixed at +91)",
  })
  .transform((val) => (val ? normalizeIndianMobile(val) : null));

function humanNameSchema(label = "Name") {
  return z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(80, `${label} must be 80 characters or fewer`)
    .regex(
      /^[A-Za-z][A-Za-z\s.'-]{1,79}$/,
      `${label} must start with a letter and only use valid name characters`
    );
}

const humanNameOptionalSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .refine(
    (val) => !val || /^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(val),
    "Name must be 2–80 characters, start with a letter, and contain valid characters"
  )
  .transform((val) => (val && val.length > 0 ? val : null));

const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/,
    "Password must include at least one uppercase letter, one lowercase letter, and a number"
  );

const indianRegistrationSchema = z
  .string()
  .trim()
  .min(3, "Registration number must be at least 3 characters")
  .max(24, "Registration number must be 24 characters or fewer")
  .transform((val) => val.toUpperCase().replace(/\s+/g, " "))
  .refine((val) => /^[A-Z0-9][A-Z0-9 -]{2,23}$/.test(val) && /(?=.*[A-Z])(?=.*\d)/.test(val), {
    message: "Registration number must contain letters and digits (e.g. MH12 AB 4821)",
  });

module.exports = {
  normalizeIndianMobile,
  indianMobileRequiredSchema,
  indianMobileOptionalSchema,
  humanNameSchema,
  humanNameOptionalSchema,
  strongPasswordSchema,
  indianRegistrationSchema,
};
