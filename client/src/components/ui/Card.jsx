export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-md border border-[#63595C]/12 bg-white shadow-[0_1px_3px_rgba(99,89,92,0.04)] transition-all duration-200 dark:border-[#DECDF5]/10 dark:bg-[#1D1A1B] dark:shadow-[0_2px_10px_rgba(0,0,0,0.18)] ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = "" }) {
  return (
    <div
      className={`border-b border-[#63595C]/10 px-4 py-3.5 sm:px-5 dark:border-[#DECDF5]/10 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }) {
  return (
    <h2
      className={`text-sm font-semibold tracking-[-0.01em] text-[#241F21] sm:text-base dark:text-[#F5F2EC] ${className}`}
    >
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = "" }) {
  return (
    <p className={`mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9] ${className}`}>{children}</p>
  );
}

export function CardContent({ children, className = "" }) {
  return <div className={`p-4 sm:p-5 ${className}`}>{children}</div>;
}
