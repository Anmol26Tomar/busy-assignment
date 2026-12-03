import { Link, NavLink } from "react-router-dom";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Compass,
  LayoutDashboard,
  Package,
  Route,
  Truck,
  Wrench,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { BrandLogo } from "../common/BrandLogo";

export function Sidebar({
  activeAlertCount = 0,
  collapsed = false,
  onToggleCollapse,
}) {
  const { isFleetManager } = useAuth();

  const navItems = isFleetManager
    ? [
        { to: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
        { to: "/vehicles", label: "Vehicles", shortLabel: "Vehicles", icon: Truck },
        { to: "/services", label: "Services", shortLabel: "Services", icon: Wrench },
        {
          to: "/alerts",
          label: "Alerts",
          shortLabel: "Alerts",
          icon: AlertTriangle,
          badge: activeAlertCount,
        },
        { to: "/trips-fuel", label: "Trips & Fuel", shortLabel: "Trips", icon: Route },
        { to: "/parts", label: "Parts", shortLabel: "Parts", icon: Package },
        { to: "/inspections", label: "Checklists", shortLabel: "Checks", icon: ClipboardList },
        { to: "/fleet-hub", label: "Fleet Hub", shortLabel: "Hub", icon: Compass },
      ]
    : [
        { to: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
        { to: "/my-services", label: "Assigned", shortLabel: "Assigned", icon: ClipboardCheck },
        { to: "/services", label: "Services", shortLabel: "Services", icon: Wrench },
        { to: "/trips-fuel", label: "Trips & Fuel", shortLabel: "Trips", icon: Route },
        { to: "/parts", label: "Parts", shortLabel: "Parts", icon: Package },
        { to: "/inspections", label: "Checklists", shortLabel: "Checks", icon: ClipboardList },
        { to: "/fleet-hub", label: "Fleet Hub", shortLabel: "Hub", icon: Compass },
      ];

  return (
    <>
      {/* Desktop sticky collapsible left sidebar (lg+) */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[#63595C]/12 bg-[#F3F0EA]/85 text-[#63595C] transition-all duration-200 dark:border-[#DECDF5]/10 dark:bg-[#191617] dark:text-[#B0A6A9] lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? "w-16" : "w-56"
        }`}
        aria-label="Desktop navigation"
      >
        <div
          className={`flex h-14 shrink-0 items-center border-b border-[#63595C]/10 dark:border-[#DECDF5]/10 ${
            collapsed ? "justify-center gap-0.5 px-1" : "justify-between px-4"
          }`}
        >
          <Link
            to="/"
            aria-label="FleetOps homepage"
            title="Go to homepage"
            className="flex items-center gap-2.5 overflow-hidden transition-opacity hover:opacity-90"
          >
            <BrandLogo size="sm" />
            {!collapsed && (
              <span className="truncate text-sm font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
                FleetOps
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`rounded-[4px] text-[#63595C] transition-colors hover:bg-[#4C8577]/10 hover:text-[#4C8577] dark:text-[#B0A6A9] dark:hover:bg-[#4C8577]/20 dark:hover:text-[#FAF9F6] cursor-pointer ${
              collapsed ? "p-0.5" : "p-1"
            }`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `relative flex h-9 items-center ${
                    collapsed ? "justify-center px-2" : "justify-between px-3"
                  } rounded-[4px] text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-[#4C8577] text-[#FAF9F6] shadow-[0_1px_3px_rgba(76,133,119,0.28)]"
                      : "text-[#63595C] hover:bg-[#4C8577]/10 hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#4C8577]/15 dark:hover:text-[#F5F2EC]"
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rounded-full bg-[#C6AE82] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-[#241F21] tabular-nums">
                    {item.badge}
                  </span>
                )}
                {collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#C6AE82]" />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-[#63595C]/10 p-3 dark:border-[#DECDF5]/10">
          <div
            className={`flex items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#63595C]/80 dark:text-[#C6AE82]/80 ${
              collapsed ? "justify-center" : ""
            }`}
            title={isFleetManager ? "Fleet Manager" : "Technician"}
          >
            {!collapsed && <span className="h-1.5 w-1.5 rounded-full bg-[#C6AE82]" />}
            <span>
              {collapsed ? (isFleetManager ? "MGR" : "TECH") : isFleetManager ? "Fleet Manager" : "Technician"}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet bottom navigation bar (< lg) */}
      <nav
        aria-label="Mobile navigation"
        className="glass-surface fixed inset-x-0 bottom-0 z-40 border-t lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-around overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex min-h-[56px] min-w-[54px] flex-1 shrink-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                    isActive
                      ? "text-[#4C8577] font-semibold dark:text-[#84BBAE]"
                      : "text-[#63595C] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC]"
                  }`
                }
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span className="absolute -right-2 -top-1 rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold leading-3.5 text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}
