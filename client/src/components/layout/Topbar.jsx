import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, LogOut, Menu } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { RoleBadge } from "../common/StatusBadge";
import { Button } from "../ui/Button";

export function Topbar({ activeAlertCount = 0, onOpenSidebar }) {
  const { user, isFleetManager, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:block">
          <p className="text-xs font-medium text-slate-500">
            Fleet Maintenance Operations
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isFleetManager && (
          <Link
            to="/alerts"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeAlertCount > 0
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Alerts</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                activeAlertCount > 0
                  ? "bg-rose-600 text-white"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {activeAlertCount}
            </span>
          </Link>
        )}

        <div className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 sm:flex">
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
            <p className="text-[11px] text-slate-500">{user?.email}</p>
          </div>
          {user?.role && <RoleBadge role={user.role} />}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          aria-label="Log out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
