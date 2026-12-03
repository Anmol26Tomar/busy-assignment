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
    <thead className="border-b border-[#63595C]/12 bg-[#F3F0EA]/80 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617] dark:text-[#B0A6A9]">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return (
    <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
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
          ? "cursor-pointer hover:bg-[#DECDF5]/15 dark:hover:bg-[#DECDF5]/[0.04] focus-visible:outline-none focus-visible:bg-[#DECDF5]/25 dark:focus-visible:bg-[#DECDF5]/10"
          : "hover:bg-[#F3F0EA]/60 dark:hover:bg-[#242022]/50"
      } transition-colors duration-150 ${className}`}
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
    <td className={`px-4 py-3.5 align-middle text-[#241F21] dark:text-[#E5DFDA] ${className}`}>
      {children}
    </td>
  );
}
