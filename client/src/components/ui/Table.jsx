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
    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TableRow({ children, className = "", onClick }) {
  return (
    <tr
      onClick={onClick}
      className={`${onClick ? "cursor-pointer hover:bg-slate-50/80" : "hover:bg-slate-50/50"} transition-colors ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className = "" }) {
  return <th className={`px-4 py-3 whitespace-nowrap ${className}`}>{children}</th>;
}

export function TableCell({ children, className = "" }) {
  return <td className={`px-4 py-3.5 align-middle text-slate-700 ${className}`}>{children}</td>;
}
