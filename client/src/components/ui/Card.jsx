export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors duration-150 dark:border-zinc-800 dark:bg-zinc-900 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = "" }) {
  return (
    <div
      className={`border-b border-stone-200/70 px-4 py-3.5 sm:px-5 dark:border-zinc-800 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }) {
  return (
    <h2 className={`text-sm font-semibold text-zinc-900 sm:text-base dark:text-zinc-100 ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = "" }) {
  return (
    <p className={`mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 ${className}`}>{children}</p>
  );
}

export function CardContent({ children, className = "" }) {
  return <div className={`p-4 sm:p-5 ${className}`}>{children}</div>;
}
