import { NavLink } from "react-router-dom";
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
        className={`hidden shrink-0 flex-col border-r border-stone-200 bg-white transition-all duration-200 dark:border-zinc-800 dark:bg-zinc-950 lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? "w-16" : "w-56"
        }`}
        aria-label="Desktop navigation"
      >
        <div
          className={`flex h-14 shrink-0 items-center border-b border-stone-200 dark:border-zinc-800 ${
            collapsed ? "justify-center gap-0.5 px-1" : "justify-between px-4"
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <BrandLogo size="sm" />
            {!collapsed && (
              <span className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                FleetOps
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`rounded-md text-zinc-400 hover:bg-stone-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer ${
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

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `relative flex h-9 items-center ${
                    collapsed ? "justify-center px-2" : "justify-between px-2.5"
                  } rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#13342e] text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "text-zinc-600 hover:bg-stone-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rounded-full bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
                {collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-600" />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-stone-200 p-2.5 dark:border-zinc-800">
          <p
            className={`px-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 ${
              collapsed ? "text-center" : ""
            }`}
            title={isFleetManager ? "Fleet Manager" : "Technician"}
          >
            {collapsed ? (isFleetManager ? "MGR" : "TECH") : isFleetManager ? "Fleet Manager" : "Technician"}
          </p>
        </div>
      </aside>

      {/* Mobile & Tablet bottom navigation bar (< lg) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 lg:hidden"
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
                      ? "text-[#13342e] font-semibold dark:text-white"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-200"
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
