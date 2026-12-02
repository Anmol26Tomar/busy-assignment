const VARIANTS = {
  primary:
    "bg-[#13342e] text-white hover:bg-[#0d2520] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 focus-visible:ring-zinc-500 border border-transparent shadow-xs",
  secondary:
    "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 focus-visible:ring-zinc-500 border border-transparent shadow-xs",
  outline:
    "bg-white text-zinc-800 hover:bg-stone-50 border border-stone-200 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-800 focus-visible:ring-zinc-400 shadow-xs",
  danger:
    "bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 focus-visible:ring-rose-500 border border-transparent shadow-xs",
  ghost:
    "bg-transparent text-zinc-600 hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 focus-visible:ring-zinc-400 border border-transparent",
};

const SIZES = {
  sm: "min-h-[34px] px-2.5 py-1.5 text-xs gap-1.5",
  md: "min-h-[38px] px-3.5 py-2 text-sm gap-2",
  lg: "min-h-[42px] px-4 py-2.5 text-sm gap-2",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
