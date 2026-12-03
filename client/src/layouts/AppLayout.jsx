import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Sidebar } from "../components/layout/Sidebar";
import { Topbar } from "../components/layout/Topbar";
import { alertService } from "../services/alertService";
import { useAuth } from "../hooks/useAuth";

const SIDEBAR_COLLAPSE_KEY = "fleetops_sidebar_collapsed";

export function AppLayout() {
  const { isFleetManager } = useAuth();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [activeAlertCount, setActiveAlertCount] = useState(0);

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const refreshAlertCount = useCallback(async () => {
    if (!isFleetManager) {
      setActiveAlertCount(0);
      return;
    }
    try {
      const count = await alertService.getCount();
      setActiveAlertCount(count);
    } catch {
      // Ignore badge polling failures silently
    }
  }, [isFleetManager]);

  useEffect(() => {
    refreshAlertCount();
  }, [refreshAlertCount]);

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] bg-[radial-gradient(ellipse_at_top_right,_rgba(222,205,245,0.22),transparent_48%)] transition-colors duration-200 dark:bg-[#151314] dark:bg-[radial-gradient(ellipse_at_top_right,_rgba(76,133,119,0.08),transparent_48%)]">
      <Sidebar
        activeAlertCount={activeAlertCount}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar activeAlertCount={activeAlertCount} />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:py-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <Outlet context={{ refreshAlertCount, activeAlertCount }} />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
