import { useState } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import { AppRoutes } from "../routes/AppRoutes";
import { alertService, dashboardService } from "../services/alertService";
import { vehicleService } from "../services/vehicleService";
import { serviceRecordService } from "../services/serviceRecordService";
import { authService } from "../services/authService";
import { operationsService } from "../services/operationsService";
import { fleetOpsService } from "../services/fleetOpsService";

function TestAuthShell({ initialUser, initialEntries }) {
  const [currentUser, setCurrentUser] = useState(initialUser);
  const authValue = {
    user: currentUser,
    loading: false,
    isAuthenticated: Boolean(currentUser),
    isFleetManager: currentUser?.role === "FLEET_MANAGER",
    isTechnician: currentUser?.role === "TECHNICIAN",
    login: vi.fn(),
    signup: (payload) => authService.signup(payload),
    logout: vi.fn(async () => {
      setCurrentUser(null);
    }),
    refreshUser: vi.fn(),
  };

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={initialEntries}>
          <AuthContext.Provider value={authValue}>
            <AppRoutes />
          </AuthContext.Provider>
        </MemoryRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}

function renderApp({ user = null, initialEntries = ["/"] } = {}) {
  return render(<TestAuthShell initialUser={user} initialEntries={initialEntries} />);
}

describe("Frontend UI, Theme, RBAC, Alerts, CSV, and Dashboard Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(alertService, "getCount").mockResolvedValue(2);
    vi.spyOn(authService, "listPendingTechnicians").mockResolvedValue([]);
    vi.spyOn(authService, "listUsers").mockResolvedValue([
      {
        id: "t1",
        name: "Priya Nair",
        email: "priya.tech@fleetops.in",
        role: "TECHNICIAN",
        employeeId: "TECH-201",
      },
    ]);
  });

  it("toggles light/dark theme and persists preference in localStorage", () => {
    renderApp({ initialEntries: ["/login"] });

    const toggle = screen.getByRole("button", { name: /switch to light mode/i });
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("fleetops_theme")).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: /switch to dark mode/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("fleetops_theme")).toBe("dark");
  });

  it("renders Landing page at / with Three.js 3D vehicle animation and navigates to Login/Signup", () => {
    renderApp({ initialEntries: ["/"] });

    expect(
      screen.getByRole("heading", { name: /Keep every commercial vehicle compliant/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Interactive 3D commercial fleet vehicle animation/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Live Telemetry/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Technician Signup/i })[0]);
    expect(
      screen.getByRole("heading", { name: /Register as a Fleet Technician/i })
    ).toBeInTheDocument();
  });

  it("renders Login page with 3D vehicle visual and Indian demo credential quick-fill", () => {
    renderApp({ initialEntries: ["/login"] });

    expect(screen.getByText("FleetOps")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Sign in to your account/i })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Animated 3D fleet delivery vehicle/i })).toBeInTheDocument();

    fireEvent.click(screen.getByText("rajesh.manager@fleetops.in"));
    expect(screen.getByLabelText(/Email address/i)).toHaveValue("rajesh.manager@fleetops.in");
  });

  it("renders manager dashboard metrics, 3D showcase, Indian worker roster, and redirects logout to /", async () => {
    vi.spyOn(dashboardService, "getSummary").mockResolvedValue({
      headline: {
        vehiclesDue: 3,
        vehiclesInService: 1,
        servicesCompletedThisWeek: 2,
        vehiclesOverdue: 2,
      },
      statusBreakdown: { DUE: 3, BOOKED: 2, IN_SERVICE: 1, COMPLETED: 5 },
      technicianBreakdown: [
        {
          technicianId: "t1",
          name: "Priya Nair",
          email: "priya.tech@fleetops.in",
          employeeId: "TECH-201",
          phone: "+91 98451 63209",
          specialty: "Diesel Drivetrain & BS6 Diagnostics",
          experienceYears: 7,
          availability: "In Bay 2",
          location: "Pune Chakan Hub",
          activeCount: 2,
          due: 0,
          booked: 1,
          inService: 1,
          completed: 3,
          totalAssigned: 5,
        },
      ],
      weeklyCompletions: Array.from({ length: 8 }, (_, idx) => ({
        weekStart: `2026-10-0${idx + 1}T00:00:00.000Z`,
        weekLabel: `2026-10-0${idx + 1}`,
        count: idx % 3,
      })),
    });

    renderApp({
      user: {
        id: "m1",
        name: "Rajesh Sharma",
        email: "rajesh.manager@fleetops.in",
        role: "FLEET_MANAGER",
        employeeId: "EMP-1001",
      },
      initialEntries: ["/dashboard"],
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Fleet Maintenance Overview" })).toBeInTheDocument();
    });

    expect(screen.getByText("VEHICLES DUE")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage Vehicles" })).toBeInTheDocument();
    expect(screen.getByText("Services Completed per Week (Last 8 Weeks)")).toBeInTheDocument();
    expect(screen.getByText("Records by Status")).toBeInTheDocument();
    expect(screen.getByText("Technician Workload Chart")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Interactive 3D fleet showcase vehicle/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText("Priya Nair").length).toBeGreaterThan(0);
    expect(screen.getAllByText("TECH-201").length).toBeGreaterThan(0);

    // Both desktop and mobile/tablet bottom navigation are present
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Mobile navigation" })).toBeInTheDocument();

    // Collapsible desktop sidebar
    const collapseBtn = screen.getByRole("button", { name: /Collapse sidebar/i });
    fireEvent.click(collapseBtn);
    expect(localStorage.getItem("fleetops_sidebar_collapsed")).toBe("true");
    expect(screen.getByRole("button", { name: /Expand sidebar/i })).toBeInTheDocument();

    // Logout redirects straight to public home page (/), not /login
    fireEvent.click(screen.getByRole("button", { name: /Log out/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Keep every commercial vehicle compliant/i })
      ).toBeInTheDocument();
    });
  });

  it("enforces technician RBAC navigation and hides manager-only routes", async () => {
    vi.spyOn(serviceRecordService, "listAssigned").mockResolvedValue({
      services: [
        {
          id: "s1",
          description: "BS6 drivetrain inspection",
          status: "BOOKED",
          isOverdue: false,
          scheduledDate: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          vehicle: {
            registrationNumber: "KA03 EF 2154",
            make: "Maruti Suzuki",
            model: "Eeco Cargo",
          },
        },
      ],
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
    });

    renderApp({
      user: {
        id: "t1",
        name: "Priya Nair",
        email: "priya.tech@fleetops.in",
        role: "TECHNICIAN",
        employeeId: "TECH-201",
      },
      initialEntries: ["/vehicles"],
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "My Assigned Services" })
      ).toBeInTheDocument();
    });
    expect(screen.queryByText("Alerts")).not.toBeInTheDocument();
    expect(screen.getAllByText("BS6 drivetrain inspection").length).toBeGreaterThan(0);
  });

  it("renders Vehicles page with Indian fleet data and CSV Odometer Import modal", async () => {
    vi.spyOn(vehicleService, "list").mockResolvedValue({
      vehicles: [
        {
          id: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata",
          model: "Ace Gold CX",
          year: 2023,
          vehicleType: "Mini Cargo Truck",
          ownerName: "Sahyadri Express Freight Pvt. Ltd.",
          hubLocation: "Pune, MH",
          currentOdometer: 48200,
          dateIntervalDays: 90,
          mileageInterval: 10000,
          isArchived: false,
          overdueAlerts: [{ id: "a1" }],
          maintenanceSummary: {
            nextDueDate: new Date().toISOString(),
            nextDueOdometer: 48000,
            isIntervalReached: true,
          },
        },
      ],
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
    });

    renderApp({
      user: {
        id: "m1",
        name: "Rajesh Sharma",
        email: "rajesh.manager@fleetops.in",
        role: "FLEET_MANAGER",
      },
      initialEntries: ["/vehicles"],
    });

    await waitFor(() => {
      expect(screen.getAllByText("MH12 AB 4821").length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText(/Tata Ace Gold CX/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Import Odometer CSV/i }));
    expect(screen.getByText(/Bulk Odometer CSV Import/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download Sample CSV/i })).toBeInTheDocument();
  });

  it("opens calendar popover from DatePickerField inside Add Vehicle modal", async () => {
    vi.spyOn(vehicleService, "list").mockResolvedValue({
      vehicles: [],
      meta: { total: 0, page: 1, limit: 15, totalPages: 1 },
    });

    renderApp({
      user: {
        id: "m1",
        name: "Rajesh Sharma",
        email: "rajesh.manager@fleetops.in",
        role: "FLEET_MANAGER",
      },
      initialEntries: ["/vehicles"],
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Fleet Vehicles" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Add Vehicle/i }));
    expect(screen.getByText("Last Completed Service Date")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Last Completed Service Date/i));
    expect(screen.getByRole("dialog", { name: /Calendar date picker/i })).toBeInTheDocument();
  });

  it("renders Alerts list and supports manager dismissal dialog", async () => {
    const dismissSpy = vi.spyOn(alertService, "dismiss").mockResolvedValue({ id: "a1", isDismissed: true });
    vi.spyOn(alertService, "list").mockResolvedValue([
      {
        id: "a1",
        cycleNumber: 2,
        isDismissed: false,
        createdAt: new Date().toISOString(),
        vehicle: {
          id: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata",
          model: "Ace Gold CX",
          currentOdometer: 48200,
        },
        serviceRecord: {
          id: "s1",
          description: "90-day / 10,000 km BS6 maintenance",
          dueSince: new Date().toISOString(),
        },
      },
    ]);

    renderApp({
      user: {
        id: "m1",
        name: "Rajesh Sharma",
        email: "rajesh.manager@fleetops.in",
        role: "FLEET_MANAGER",
      },
      initialEntries: ["/alerts"],
    });

    await waitFor(() => {
      expect(screen.getAllByText("MH12 AB 4821").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByRole("button", { name: /Dismiss Alert/i })[0]);
    expect(screen.getByText(/Dismiss alert for MH12 AB 4821/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Dismiss for This Cycle/i }));
    await waitFor(() => {
      expect(dismissSpy).toHaveBeenCalledWith("a1");
    });
  });

  it("renders Trips & Fuel, Parts Inventory, and Vehicle Inspection Checklists pages", async () => {
    vi.spyOn(vehicleService, "list").mockResolvedValue({
      vehicles: [
        { id: "v1", registrationNumber: "MH12 AB 4821", make: "Tata", model: "Ace Gold CX", currentOdometer: 48200 },
      ],
      meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
    });

    vi.spyOn(operationsService, "listTrips").mockResolvedValue({
      trips: [
        {
          id: "tr1",
          driverName: "Vikram Rathore",
          driverPhone: "+91 98230 14562",
          origin: "Pune Chakan Hub",
          destination: "Mumbai JNPT Terminal",
          startOdometer: 48020,
          endOdometer: 48200,
          distanceKm: 180,
          tripDate: new Date().toISOString(),
          vehicle: { id: "v1", registrationNumber: "MH12 AB 4821", make: "Tata", model: "Ace Gold CX" },
        },
      ],
      driverSummaries: [{ driverName: "Vikram Rathore", tripCount: 1, totalDistanceKm: 180 }],
      summary: { totalTrips: 1, totalDistanceKm: 180, uniqueDrivers: 1 },
    });

    vi.spyOn(operationsService, "listFuelLogs").mockResolvedValue({
      fuelLogs: [
        {
          id: "fl1",
          fillDate: new Date().toISOString(),
          odometer: 48180,
          litres: 36.5,
          costInr: 3358,
          fuelType: "Diesel",
          stationName: "HPCL Express Plaza, Lonavala",
          kmPerLitre: 15.89,
          costPerKm: 5.79,
          vehicle: { id: "v1", registrationNumber: "MH12 AB 4821", make: "Tata", model: "Ace Gold CX" },
        },
      ],
      vehicleEfficiency: [
        {
          vehicleId: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata",
          model: "Ace Gold CX",
          totalLitres: 36.5,
          totalCostInr: 3358,
          avgKmPerLitre: 15.89,
        },
      ],
      summary: { totalFills: 1, totalLitres: 36.5, totalCostInr: 3358, avgKmPerLitre: 15.89, avgCostPerKm: 5.79 },
    });

    vi.spyOn(operationsService, "listParts").mockResolvedValue({
      parts: [
        {
          id: "p1",
          sku: "PRT-BRK-02",
          name: "Heavy-Duty Front Brake Rotor & Pad Kit",
          category: "Brakes",
          stockQty: 3,
          reorderLevel: 5,
          unitCostInr: 4250,
          supplier: "Bosch Automotive India",
          isLowStock: true,
          _count: { usages: 1 },
        },
      ],
      categories: ["Brakes"],
      summary: { totalParts: 1, lowStockCount: 1, totalInventoryValueInr: 12750 },
    });

    vi.spyOn(operationsService, "listInspections").mockResolvedValue({
      inspections: [
        {
          id: "in1",
          inspectionType: "PRE_TRIP",
          overallStatus: "FAIL",
          odometer: 48200,
          inspectedAt: new Date().toISOString(),
          notes: "Held for rear brake inspection.",
          vehicle: { id: "v1", registrationNumber: "MH12 AB 4821", make: "Tata", model: "Ace Gold CX" },
          inspector: { id: "m1", name: "Rajesh Sharma" },
          items: [{ key: "brakes", label: "Service Brakes", status: "FAIL", remark: "Pad below 2 mm" }],
        },
      ],
      template: [{ key: "brakes", label: "Service Brakes" }],
      summary: { total: 1, passCount: 0, warnCount: 0, failCount: 1 },
    });

    const managerUser = {
      id: "m1",
      name: "Rajesh Sharma",
      email: "rajesh.manager@fleetops.in",
      role: "FLEET_MANAGER",
    };

    const { unmount } = renderApp({ user: managerUser, initialEntries: ["/trips-fuel"] });
    await waitFor(() => {
      expect(screen.getAllByText("Vikram Rathore").length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getByRole("button", { name: /Fuel & Efficiency/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/15\.89 km\/L/i).length).toBeGreaterThan(0);
    });
    unmount();

    const partsRender = renderApp({ user: managerUser, initialEntries: ["/parts"] });
    await waitFor(() => {
      expect(screen.getAllByText("PRT-BRK-02").length).toBeGreaterThan(0);
    });
    partsRender.unmount();

    renderApp({ user: managerUser, initialEntries: ["/inspections"] });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Vehicle Inspection Checklists" })).toBeInTheDocument();
    });
    expect(screen.getByText("Service Brakes")).toBeInTheDocument();
  });

  it("renders Manager Pending Technician Verifications and Fleet Hub compliance modules", async () => {
    vi.spyOn(dashboardService, "getSummary").mockResolvedValue({
      headline: {
        vehiclesDue: 1,
        vehiclesInService: 1,
        servicesCompletedThisWeek: 2,
        vehiclesOverdue: 1,
      },
      statusBreakdown: { DUE: 1, BOOKED: 1, IN_SERVICE: 1, COMPLETED: 2 },
      technicianBreakdown: [],
      weeklyCompletions: [],
    });

    vi.spyOn(authService, "listPendingTechnicians").mockResolvedValue([
      {
        id: "pend-1",
        name: "Rohan Kulkarni",
        email: "rohan.kulkarni@fleetops.in",
        employeeId: "EMP-2041",
        phone: "+91 98601 22419",
        specialty: "HV Battery & Thermal Loops",
        experienceYears: 4,
        location: "Pune Hinjewadi Hub",
      },
    ]);

    const approveSpy = vi.spyOn(authService, "approveTechnician").mockResolvedValue({
      id: "pend-1",
      name: "Rohan Kulkarni",
      status: "APPROVED",
    });

    const managerUser = {
      id: "m1",
      name: "Rajesh Sharma",
      email: "rajesh.manager@fleetops.in",
      role: "FLEET_MANAGER",
    };

    const dash = renderApp({ user: managerUser, initialEntries: ["/dashboard"] });
    await waitFor(() => {
      expect(screen.getByText("Pending Technician Verifications")).toBeInTheDocument();
      expect(screen.getByText("Rohan Kulkarni")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Verify & Approve/i }));
    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith("pend-1");
    });
    dash.unmount();

    vi.spyOn(fleetOpsService, "getCostReport").mockResolvedValue({
      monthlyTrend: [
        { monthLabel: "Nov 26", fuelCostInr: 32000, laborCostInr: 4800, partsCostInr: 4200, totalCostInr: 41000 },
      ],
      vehicleCosts: [
        {
          vehicleId: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata Motors",
          model: "Prima 5530.S",
          fuelCostInr: 32000,
          laborCostInr: 4800,
          partsCostInr: 4200,
          totalCostInr: 41000,
          trackedTripKm: 500,
          costPerKm: 82,
        },
      ],
      summary: { totalFleetSpendInr: 41000, totalFuelSpendInr: 32000, totalMaintenanceSpendInr: 9000 },
    });

    vi.spyOn(fleetOpsService, "getRenewals").mockResolvedValue({
      reminders: [
        {
          id: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata Motors",
          model: "Prima 5530.S",
          hubLocation: "Pune Chakan Hub",
          insuranceProvider: "ICICI Lombard Commercial",
          insuranceExpiryDate: new Date().toISOString(),
          registrationExpiryDate: new Date().toISOString(),
          pucExpiryDate: new Date().toISOString(),
          insuranceStatus: { status: "EXPIRING_SOON", daysRemaining: 18 },
          registrationStatus: { status: "VALID", daysRemaining: 640 },
          pucStatus: { status: "EXPIRED", daysRemaining: -4 },
        },
      ],
      summary: { totalVehicles: 1, expiredCount: 1, expiringSoonCount: 0, compliantCount: 0 },
    });

    vi.spyOn(fleetOpsService, "getLocations").mockResolvedValue({
      vehicles: [
        {
          id: "v1",
          registrationNumber: "MH12 AB 4821",
          make: "Tata Motors",
          model: "Prima 5530.S",
          hubLocation: "Pune Chakan Hub",
          assignedDriverName: "Vikram Jadhav",
          assignedDriverPhone: "+91 98221 51090",
          currentOdometer: 68420,
          currentLat: 18.7606,
          currentLng: 73.7982,
          lastLocationName: "Chakan MIDC Phase II, Pune",
          trackingStatus: "Moving",
        },
      ],
      summary: { trackedCount: 1, movingCount: 1, inBayCount: 0 },
    });

    vi.spyOn(fleetOpsService, "getWarrantyRecalls").mockResolvedValue({
      records: [
        {
          id: "wr1",
          recordType: "MANUFACTURER_RECALL",
          title: "BS6 Phase-2 AdBlue Dosing Module Firmware Campaign",
          referenceNumber: "TML-RC-2026-041",
          status: "OPEN",
          vehicle: { registrationNumber: "MH12 AB 4821", make: "Tata Motors", model: "Prima 5530.S" },
        },
      ],
      vehicleWarranties: [],
      summary: { openRecallsCount: 1, openClaimsCount: 0, activeWarrantyVehicles: 1 },
    });

    renderApp({ user: managerUser, initialEntries: ["/fleet-hub"] });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Fleet Hub & Compliance/i })).toBeInTheDocument();
      expect(screen.getAllByText("MH12 AB 4821").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /^Renewals$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Statutory Insurance, Registration/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Drivers$/i }));
    await waitFor(() => {
      expect(screen.getByText("Vikram Jadhav")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Live GPS$/i }));
    await waitFor(() => {
      expect(screen.getByText("India Fleet Corridor Telemetry")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Warranty & Recalls/i }));
    await waitFor(() => {
      expect(screen.getByText("TML-RC-2026-041")).toBeInTheDocument();
    });
  });

  it("enforces fixed +91 10-digit mobile and field validations on Technician Signup", async () => {
    const signupSpy = vi.spyOn(authService, "signup").mockResolvedValue({
      pendingApproval: true,
      user: {
        id: "new-tech-1",
        name: "Rohan Kulkarni",
        email: "rohan.new@fleetops.in",
        employeeId: "REQ-4421",
      },
    });

    renderApp({ initialEntries: ["/signup"] });

    expect(screen.getByLabelText("Country code +91")).toHaveTextContent("+91");

    const phoneInput = screen.getByLabelText(/Mobile number/i);
    fireEvent.change(phoneInput, { target: { value: "ab98601-2241" } });
    expect(phoneInput).toHaveValue("986012241"); // 9 digits cleanly sanitized

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: "1234" } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: "bad-email" } });
    fireEvent.change(screen.getByLabelText(/Trade specialty/i), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Service hub/i), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: "weak" } });

    fireEvent.click(screen.getByRole("button", { name: /Submit for Manager Verification/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter a valid full name/i)).toBeInTheDocument();
      expect(screen.getByText(/Enter exactly 10 digits/i)).toBeInTheDocument();
      expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/Use 8\+ chars with uppercase/i)).toBeInTheDocument();
    });
    expect(signupSpy).not.toHaveBeenCalled();

    // Fix inputs with valid 10-digit mobile & valid details
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: "Rohan Kulkarni" } });
    fireEvent.change(phoneInput, { target: { value: "9860122419" } });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: "rohan.new@fleetops.in" },
    });
    fireEvent.change(screen.getByLabelText(/Trade specialty/i), {
      target: { value: "EV HV Cooling" },
    });
    fireEvent.change(screen.getByLabelText(/Service hub/i), {
      target: { value: "Pune Hinjewadi" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: "TechPass123" } });

    fireEvent.click(screen.getByRole("button", { name: /Submit for Manager Verification/i }));

    await waitFor(() => {
      expect(signupSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Rohan Kulkarni",
          phone: "+91 98601 22419",
          email: "rohan.new@fleetops.in",
          specialty: "EV HV Cooling",
          location: "Pune Hinjewadi",
        })
      );
      expect(screen.getByText(/Registration submitted for Rohan Kulkarni/i)).toBeInTheDocument();
    });
  });

  it("navigates to homepage when clicking FleetOps logo on login page or inside workspace", async () => {
    // 1. Clicking logo on Login page goes to /
    const { unmount } = renderApp({ initialEntries: ["/login"] });
    fireEvent.click(screen.getByRole("link", { name: /FleetOps homepage/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Keep every commercial vehicle compliant/i })
      ).toBeInTheDocument();
    });
    unmount();

    // 2. Clicking logo inside authenticated workspace goes to /
    vi.spyOn(dashboardService, "getSummary").mockResolvedValue({
      headline: {
        vehiclesDue: 1,
        vehiclesInService: 0,
        servicesCompletedThisWeek: 1,
        vehiclesOverdue: 0,
      },
      statusBreakdown: { DUE: 1, BOOKED: 0, IN_SERVICE: 0, COMPLETED: 1 },
      technicianBreakdown: [],
      weeklyCompletions: [],
    });

    renderApp({
      user: {
        id: "m1",
        name: "Rajesh Sharma",
        email: "rajesh.manager@fleetops.in",
        role: "FLEET_MANAGER",
        employeeId: "EMP-1001",
      },
      initialEntries: ["/dashboard"],
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Fleet Maintenance Overview" })).toBeInTheDocument();
    });

    const homeLinks = screen.getAllByRole("link", { name: /FleetOps homepage/i });
    expect(homeLinks.length).toBe(2);
    fireEvent.click(homeLinks[0]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Keep every commercial vehicle compliant/i })
      ).toBeInTheDocument();
    });
  });
});
