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
    <header className="glass-surface sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 text-[#241F21] transition-colors duration-200 sm:px-6 dark:text-[#F5F2EC]">
      <div className="flex items-center gap-2.5">
        <Link
          to="/"
          aria-label="FleetOps homepage"
          className="flex items-center gap-2 transition-opacity hover:opacity-90 lg:hidden"
        >
          <BrandLogo size="sm" />
          <span className="text-sm font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            FleetOps
          </span>
        </Link>
        <span className="hidden items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#63595C] lg:inline-flex dark:text-[#B0A6A9]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4C8577]" />
          {ROLE_LABELS[user?.role] || "Workspace"}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {isFleetManager && activeAlertCount > 0 && (
          <Link
            to="/alerts"
            aria-label={`Overdue alerts (${activeAlertCount})`}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/90 px-2.5 py-0.5 font-mono text-[11px] font-medium text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950/80"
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#63595C] transition-colors hover:bg-[#4C8577]/10 hover:text-[#4C8577] dark:text-[#B0A6A9] dark:hover:bg-[#4C8577]/20 dark:hover:text-[#FAF9F6] cursor-pointer"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="hidden items-center gap-2 border-l border-[#63595C]/15 pl-3 text-xs md:flex dark:border-[#DECDF5]/12">
          <span className="font-medium text-[#241F21] dark:text-[#F5F2EC]">
            {user?.name}
          </span>
          {user?.employeeId && (
            <span className="rounded-md border border-[#C6AE82]/45 bg-[#C6AE82]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5C4928] dark:border-[#C6AE82]/25 dark:bg-[#C6AE82]/12 dark:text-[#C6AE82]">
              {user.employeeId}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Sign out"
          className="inline-flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 text-xs font-medium text-[#63595C] transition-colors hover:bg-[#63595C]/10 hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#DECDF5]/10 dark:hover:text-[#FAF9F6] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
