import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Topbar } from "../components/layout/Topbar";
import { alertService } from "../services/alertService";
import { useAuth } from "../hooks/useAuth";

export function AppLayout() {
  const { isFleetManager } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeAlertCount, setActiveAlertCount] = useState(0);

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
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activeAlertCount={activeAlertCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          activeAlertCount={activeAlertCount}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet context={{ refreshAlertCount, activeAlertCount }} />
        </main>
      </div>
    </div>
  );
}
