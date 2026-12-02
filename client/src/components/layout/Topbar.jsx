import { Link, useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";
import { ROLE_LABELS } from "../../utils/formatters";
import { BrandLogo } from "../common/BrandLogo";

export function Topbar({ activeAlertCount = 0 }) {
  const { user, isFleetManager, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  async function handleLogout() {
    navigate("/", { replace: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    await logout();
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur-xs transition-colors duration-150 sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2 lg:hidden">
          <BrandLogo size="sm" />
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            FleetOps
          </span>
        </div>
        <span className="hidden text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 lg:inline">
          {ROLE_LABELS[user?.role] || "Workspace"}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {isFleetManager && activeAlertCount > 0 && (
          <Link
            to="/alerts"
            aria-label={`Overdue alerts (${activeAlertCount})`}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600 dark:bg-rose-400" />
            <span className="tabular-nums">{activeAlertCount} overdue</span>
          </Link>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Light mode" : "Dark mode"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="hidden items-center gap-2 border-l border-stone-200 pl-3 text-xs md:flex dark:border-zinc-800">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            {user?.name}
          </span>
          {user?.employeeId && (
            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
              {user.employeeId}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Sign out"
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
