const BASE_CONTROL =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-500";

function FieldWrapper({ label, htmlFor, required, hint, error, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          {label}
          {required && <span className="ml-0.5 text-rose-600">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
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
        className={`${BASE_CONTROL} ${error ? "border-rose-400 focus:border-rose-500" : "border-slate-300 focus:border-blue-500"} ${inputClassName}`}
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
        className={`${BASE_CONTROL} ${error ? "border-rose-400 focus:border-rose-500" : "border-slate-300 focus:border-blue-500"}`}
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
        className={`${BASE_CONTROL} ${error ? "border-rose-400 focus:border-rose-500" : "border-slate-300 focus:border-blue-500"}`}
        {...props}
      />
    </FieldWrapper>
  );
}
