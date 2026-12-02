const BASE_CONTROL =
  "min-h-[40px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 disabled:bg-stone-100 disabled:text-zinc-500 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-zinc-100/20 dark:disabled:bg-zinc-900 dark:disabled:text-zinc-500 transition-colors";

function FieldWrapper({ label, htmlFor, required, hint, error, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          {label}
          {required && <span className="ml-0.5 text-rose-600 dark:text-rose-400">*</span>}
        </label>
      )}
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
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
        className={`${BASE_CONTROL} ${
          error
            ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
            : "border-stone-300 focus:border-zinc-500 dark:border-zinc-800 dark:focus:border-zinc-600"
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
        className={`flex min-h-[40px] w-full overflow-hidden rounded-lg border bg-white transition-colors focus-within:ring-2 focus-within:ring-zinc-900/15 dark:bg-zinc-950 dark:focus-within:ring-zinc-100/20 ${
          error
            ? "border-rose-400 focus-within:border-rose-500 dark:border-rose-500"
            : "border-stone-300 focus-within:border-zinc-500 dark:border-zinc-800 dark:focus-within:border-zinc-600"
        }`}
      >
        <span
          aria-label="Country code +91"
          className="inline-flex select-none items-center border-r border-stone-200 bg-stone-50 px-3 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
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
          className="w-full bg-transparent px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-500"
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
        className={`${BASE_CONTROL} ${
          error
            ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
            : "border-stone-300 focus:border-zinc-500 dark:border-zinc-800 dark:focus:border-zinc-600"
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
        className={`${BASE_CONTROL} ${
          error
            ? "border-rose-400 focus:border-rose-500 dark:border-rose-500"
            : "border-stone-300 focus:border-zinc-500 dark:border-zinc-800 dark:focus:border-zinc-600"
        }`}
        {...props}
      />
    </FieldWrapper>
  );
}
