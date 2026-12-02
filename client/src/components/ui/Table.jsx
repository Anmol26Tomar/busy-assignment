export function Table({ children, className = "" }) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="border-b border-stone-200 bg-stone-50/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return (
    <tbody className="divide-y divide-stone-200/70 dark:divide-zinc-800">
      {children}
    </tbody>
  );
}

export function TableRow({ children, className = "", onClick }) {
  return (
    <tr
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
      className={`${
        onClick
          ? "cursor-pointer hover:bg-stone-50/80 dark:hover:bg-zinc-800/50 focus-visible:outline-none focus-visible:bg-stone-100 dark:focus-visible:bg-zinc-800"
          : "hover:bg-stone-50/50 dark:hover:bg-zinc-800/30"
      } transition-colors ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className = "" }) {
  return <th className={`px-4 py-3 whitespace-nowrap ${className}`}>{children}</th>;
}

export function TableCell({ children, className = "" }) {
  return (
    <td className={`px-4 py-3.5 align-middle text-zinc-700 dark:text-zinc-300 ${className}`}>
      {children}
    </td>
  );
}
