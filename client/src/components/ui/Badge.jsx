const BADGE_VARIANTS = {
  slate:
    "bg-[#F3F0EA] text-[#63595C] border-[#63595C]/15 dark:bg-[#262223] dark:text-[#C8BFC2] dark:border-[#DECDF5]/12",
  amber:
    "bg-[#C6AE82]/18 text-[#5C4928] border-[#C6AE82]/45 dark:bg-[#C6AE82]/15 dark:text-[#E5D3B3] dark:border-[#C6AE82]/30",
  blue:
    "bg-[#DECDF5]/45 text-[#4A3B63] border-[#DECDF5] dark:bg-[#DECDF5]/12 dark:text-[#DECDF5] dark:border-[#DECDF5]/25",
  indigo:
    "bg-[#4C8577]/12 text-[#325E53] border-[#4C8577]/30 dark:bg-[#4C8577]/20 dark:text-[#8DC2B5] dark:border-[#4C8577]/35",
  emerald:
    "bg-[#4C8577]/15 text-[#2C554B] border-[#4C8577]/35 dark:bg-[#4C8577]/22 dark:text-[#96CBC0] dark:border-[#4C8577]/40",
  rose:
    "bg-rose-50/90 text-rose-800 border-rose-200/80 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-800/50",
};

const DOT_COLORS = {
  slate: "bg-[#63595C] dark:bg-[#B0A6A9]",
  amber: "bg-[#A88B57] dark:bg-[#C6AE82]",
  blue: "bg-[#7C669E] dark:bg-[#DECDF5]",
  indigo: "bg-[#4C8577] dark:bg-[#7DB8AA]",
  emerald: "bg-[#4C8577] dark:bg-[#7DB8AA]",
  rose: "bg-rose-600 dark:bg-rose-400",
};

export function Badge({ children, variant = "slate", dot = false, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.slate} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[variant] || DOT_COLORS.slate}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
