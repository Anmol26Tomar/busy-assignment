const VARIANTS = {
  primary:
    "bg-[#4C8577] text-white hover:bg-[#3D6E62] dark:bg-[#4C8577] dark:text-[#FAF9F6] dark:hover:bg-[#5A9687] focus-visible:ring-[#4C8577] border border-transparent shadow-[0_1px_2px_rgba(99,89,92,0.14)]",
  secondary:
    "bg-[#63595C] text-[#FAF9F6] hover:bg-[#51484B] dark:bg-[#2A2527] dark:text-[#F5F2EC] dark:hover:bg-[#352F31] focus-visible:ring-[#63595C] border border-transparent shadow-xs",
  outline:
    "bg-white/90 text-[#241F21] hover:bg-[#F3F0EA] hover:border-[#C6AE82] border border-[#63595C]/20 dark:bg-[#1D1A1B] dark:text-[#F5F2EC] dark:border-[#DECDF5]/15 dark:hover:bg-[#242022] dark:hover:border-[#C6AE82]/50 focus-visible:ring-[#4C8577] shadow-xs",
  accent:
    "bg-[#C6AE82]/20 text-[#4E3F24] hover:bg-[#C6AE82]/35 border border-[#C6AE82]/50 dark:bg-[#C6AE82]/15 dark:text-[#E6D4B2] dark:border-[#C6AE82]/35 dark:hover:bg-[#C6AE82]/25 focus-visible:ring-[#C6AE82]",
  danger:
    "bg-[#9F3A3A] text-white hover:bg-[#862E2E] dark:bg-[#A94444] dark:hover:bg-[#B85252] focus-visible:ring-[#9F3A3A] border border-transparent shadow-xs",
  ghost:
    "bg-transparent text-[#63595C] hover:bg-[#63595C]/8 hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#DECDF5]/8 dark:hover:text-[#FAF9F6] focus-visible:ring-[#4C8577] border border-transparent",
};

const SIZES = {
  sm: "min-h-[34px] px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-[38px] px-4 py-2 text-sm gap-2",
  lg: "min-h-[44px] px-5 py-2.5 text-sm gap-2",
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
      className={`inline-flex items-center justify-center rounded-[4px] font-medium tracking-[-0.005em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#151314] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
