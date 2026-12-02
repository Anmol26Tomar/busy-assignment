import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/common/ProtectedRoute";
import { AppLayout } from "../layouts/AppLayout";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { VehiclesPage } from "../pages/VehiclesPage";
import { VehicleDetailPage } from "../pages/VehicleDetailPage";
import { ServicesPage } from "../pages/ServicesPage";
import { ServiceDetailPage } from "../pages/ServiceDetailPage";
import { AssignedServicesPage } from "../pages/AssignedServicesPage";
import { AlertsPage } from "../pages/AlertsPage";
import { TripsFuelPage } from "../pages/TripsFuelPage";
import { PartsInventoryPage } from "../pages/PartsInventoryPage";
import { InspectionsPage } from "../pages/InspectionsPage";
import { FleetHubPage } from "../pages/FleetHubPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<LoginPage initialMode="signup" />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="/my-services" element={<AssignedServicesPage />} />
          <Route path="/trips-fuel" element={<TripsFuelPage />} />
          <Route path="/parts" element={<PartsInventoryPage />} />
          <Route path="/inspections" element={<InspectionsPage />} />
          <Route path="/fleet-hub" element={<FleetHubPage />} />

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
