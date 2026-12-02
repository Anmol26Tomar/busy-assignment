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

function TestAuthShell({ initialUser, initialEntries }) {
  const [currentUser, setCurrentUser] = useState(initialUser);
  const authValue = {
    user: currentUser,
    loading: false,
    isAuthenticated: Boolean(currentUser),
    isFleetManager: currentUser?.role === "FLEET_MANAGER",
    isTechnician: currentUser?.role === "TECHNICIAN",
    login: vi.fn(),
    signup: vi.fn(),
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

    const toggle = screen.getByRole("button", { name: /switch to dark mode/i });
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("fleetops_theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /switch to light mode/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("fleetops_theme")).toBe("light");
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

    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));
    expect(
      screen.getByRole("heading", { name: /Create your FleetOps account/i })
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
    expect(screen.getByText("3D Fleet Bay Showcase")).toBeInTheDocument();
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
});
