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
