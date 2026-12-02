import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/common/ProtectedRoute";
import { AppLayout } from "../layouts/AppLayout";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { VehiclesPage } from "../pages/VehiclesPage";
import { VehicleDetailPage } from "../pages/VehicleDetailPage";
import { ServicesPage } from "../pages/ServicesPage";
import { ServiceDetailPage } from "../pages/ServiceDetailPage";
import { AssignedServicesPage } from "../pages/AssignedServicesPage";
import { AlertsPage } from "../pages/AlertsPage";
import { useAuth } from "../hooks/useAuth";

function HomeRedirect() {
  const { user } = useAuth();
  if (user?.role === "TECHNICIAN") {
    return <Navigate to="/my-services" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="/my-services" element={<AssignedServicesPage />} />

          {/* Manager-only routes */}
          <Route element={<ProtectedRoute allowedRoles={["FLEET_MANAGER"]} />}>
            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
