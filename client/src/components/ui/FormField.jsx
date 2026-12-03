const BASE_CONTROL =
  "min-h-[40px] w-full rounded-[4px] border bg-white px-3 py-2 text-sm text-[#241F21] placeholder:text-[#63595C]/55 focus:outline-none focus:ring-2 focus:ring-[#4C8577]/20 disabled:bg-[#F3F0EA] disabled:text-[#63595C] dark:bg-[#151314] dark:text-[#F5F2EC] dark:placeholder:text-[#B0A6A9]/55 dark:focus:ring-[#4C8577]/30 dark:disabled:bg-[#242022] dark:disabled:text-[#B0A6A9] transition-colors duration-150";

function FieldWrapper({ label, htmlFor, required, hint, error, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-xs font-medium text-[#63595C] dark:text-[#C8BFC2]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#9F3A3A] dark:text-rose-400">*</span>}
        </label>
      )}
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-[#63595C]/80 dark:text-[#B0A6A9]/80">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}

export function InputField({
  label,
  id,
  required,
  hint,
  error,
  className = "",
  inputClassName = "",
  ...props
}) {
  return (
    <FieldWrapper
      label={label}
      htmlFor={id}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={id}
        required={required}
        className={`${BASE_CONTROL} ${error
          ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
          : "border-[#63595C]/22 focus:border-[#4C8577] dark:border-[#DECDF5]/15 dark:focus:border-[#4C8577]"
          } ${inputClassName}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function extractIndianTenDigits(value) {
  const str = String(value || "").trim();
  const withoutCode = str.replace(/^\+91[\s-]*/, "");
  return withoutCode.replace(/\D/g, "").slice(0, 10);
}

export function formatIndianMobile(value) {
  const digits = extractIndianTenDigits(value);
  if (digits.length !== 10) return "";
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function IndianPhoneField({
  label,
  id,
  required,
  hint,
  error,
  value,
  onChange,
  placeholder = "9860122419",
  className = "",
  disabled = false,
}) {
  const digits = extractIndianTenDigits(value);

  return (
    <FieldWrapper
      label={label}
      htmlFor={id}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <div
        className={`flex min-h-[40px] w-full overflow-hidden rounded-[4px] border bg-white transition-colors focus-within:ring-2 focus-within:ring-[#4C8577]/20 dark:bg-[#151314] dark:focus-within:ring-[#4C8577]/30 ${
          error
            ? "border-rose-400 focus-within:border-rose-500 dark:border-rose-500"
            : "border-[#63595C]/22 focus-within:border-[#4C8577] dark:border-[#DECDF5]/15 dark:focus-within:border-[#4C8577]"
        }`}
      >
        <span
          aria-label="Country code +91"
          className="inline-flex select-none items-center border-r border-[#C6AE82]/35 bg-[#F3F0EA] px-3 font-mono text-xs font-semibold text-[#63595C] dark:border-[#C6AE82]/20 dark:bg-[#242022] dark:text-[#C6AE82]"
        >
          +91
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          pattern="\d{10}"
          maxLength={10}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={digits}
          onChange={(e) => onChange?.(e.target.value.replace(/\D/g, "").slice(0, 10))}
          className="w-full bg-transparent px-3 py-2 font-mono text-sm text-[#241F21] placeholder:text-[#63595C]/55 focus:outline-none disabled:text-[#63595C] dark:text-[#F5F2EC] dark:placeholder:text-[#B0A6A9]/55"
        />
      </div>
    </FieldWrapper>
  );
}

export function SelectField({
  label,
  id,
  required,
  hint,
  error,
  children,
  className = "",
  ...props
}) {
  return (
    <FieldWrapper
      label={label}
      htmlFor={id}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <select
        id={id}
        required={required}
        className={`${BASE_CONTROL} ${error
          ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
          : "border-[#63595C]/22 focus:border-[#4C8577] dark:border-[#DECDF5]/15 dark:focus:border-[#4C8577]"
          }`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export function TextareaField({
  label,
  id,
  required,
  hint,
  error,
  rows = 3,
  className = "",
  ...props
}) {
  return (
    <FieldWrapper
      label={label}
      htmlFor={id}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={`${BASE_CONTROL} ${error
          ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
          : "border-[#63595C]/22 focus:border-[#4C8577] dark:border-[#DECDF5]/15 dark:focus:border-[#4C8577]"
          }`}
        {...props}
      />
    </FieldWrapper>
  );
}
