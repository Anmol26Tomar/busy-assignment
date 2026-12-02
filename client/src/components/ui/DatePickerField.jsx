import { useEffect, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { format, isValid, parseISO } from "date-fns";
import { Calendar, X } from "lucide-react";
import "react-day-picker/style.css";

export function DatePickerField({
  id,
  label,
  value,
  onChange,
  required = false,
  placeholder = "Select date...",
  hint,
  error,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const parsedDate = value ? parseISO(value) : undefined;
  const selectedDate = parsedDate && isValid(parsedDate) ? parsedDate : undefined;

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  function handleSelect(day) {
    if (day) {
      onChange(format(day, "yyyy-MM-dd"));
    } else if (!required) {
      onChange("");
    }
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          {label}
          {required && <span className="ml-0.5 text-rose-600 dark:text-rose-400">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`flex min-h-[40px] w-full items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:bg-zinc-950 dark:focus:ring-zinc-100/20 cursor-pointer ${
            error
              ? "border-rose-400 dark:border-rose-500"
              : "border-stone-300 hover:border-stone-400 dark:border-zinc-800 dark:hover:border-zinc-700"
          }`}
        >
          <span
            className={
              selectedDate
                ? "font-mono text-xs text-zinc-900 dark:text-zinc-100"
                : "text-zinc-400 dark:text-zinc-500"
            }
          >
            {selectedDate ? format(selectedDate, "dd/MM/yyyy") : placeholder}
          </span>
          <Calendar className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
        </button>

        {!required && selectedDate && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            aria-label="Clear date"
            className="absolute right-8 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Hidden input keeps native form `required` validation working */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value={value || ""}
          onChange={() => {}}
          required
          className="pointer-events-none absolute bottom-0 left-0 h-0 w-full opacity-0"
        />
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Calendar date picker"
          className="absolute left-0 z-50 mt-1.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
            defaultMonth={selectedDate || new Date()}
            className="fleet-rdp"
          />
        </div>
      )}

      {hint && !error && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
