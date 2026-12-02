export function BrandLogo({ size = "md" }) {
  const sizes = {
    sm: "h-7 w-7 text-[11px] rounded-md",
    md: "h-8 w-8 text-xs rounded-lg",
    lg: "h-9 w-9 text-xs rounded-lg",
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-bold tracking-tight bg-[#13342e] text-white ring-1 ring-black/10 dark:bg-zinc-100 dark:text-zinc-950 dark:ring-white/15 ${sizes[size] || sizes.md}`}
      aria-hidden="true"
    >
      FO
    </div>
  );
}
