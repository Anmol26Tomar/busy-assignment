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

function renderApp({ user = null, initialEntries = ["/"] } = {}) {
  const authValue = {
    user,
    loading: false,
    isAuthenticated: Boolean(user),
    isFleetManager: user?.role === "FLEET_MANAGER",
    isTechnician: user?.role === "TECHNICIAN",
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  };

  return render(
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

describe("Frontend UI, Theme, RBAC, Alerts, CSV, and Dashboard Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(alertService, "getCount").mockResolvedValue(2);
    vi.spyOn(authService, "listUsers").mockResolvedValue([
      { id: "t1", name: "Samira Patel", email: "samira.tech@fleet.local", role: "TECHNICIAN" },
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

  it("renders Login page with Three.js visual and demo credential quick-fill", () => {
    renderApp({ initialEntries: ["/login"] });

    expect(screen.getByText("FleetOps")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Sign in to your account/i })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Animated 3D fleet delivery vehicle/i })).toBeInTheDocument();

    fireEvent.click(screen.getByText("manager@fleet.local"));
    expect(screen.getByLabelText(/Email address/i)).toHaveValue("manager@fleet.local");
  });

  it("renders manager dashboard metrics, collapsible desktop sidebar, and mobile bottom nav", async () => {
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
          name: "Samira Patel",
          email: "samira.tech@fleet.local",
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
      user: { id: "m1", name: "Alex Rivera", email: "manager@fleet.local", role: "FLEET_MANAGER" },
      initialEntries: ["/dashboard"],
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Fleet Maintenance Overview" })).toBeInTheDocument();
    });

    expect(screen.getByText("VEHICLES DUE")).toBeInTheDocument();
    expect(screen.getByText("Services Completed per Week (Last 8 Weeks)")).toBeInTheDocument();
    expect(screen.getByText("Records by Status")).toBeInTheDocument();
    expect(screen.getByText("Technician Workload Chart")).toBeInTheDocument();
    expect(screen.getAllByText("Samira Patel").length).toBeGreaterThan(0);

    // Both desktop and mobile/tablet bottom navigation are present
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Mobile navigation" })).toBeInTheDocument();

    // Collapsible desktop sidebar
    const collapseBtn = screen.getByRole("button", { name: /Collapse sidebar/i });
    fireEvent.click(collapseBtn);
    expect(localStorage.getItem("fleetops_sidebar_collapsed")).toBe("true");
    expect(screen.getByRole("button", { name: /Expand sidebar/i })).toBeInTheDocument();
  });

  it("enforces technician RBAC navigation and hides manager-only routes", async () => {
    vi.spyOn(serviceRecordService, "listAssigned").mockResolvedValue({
      services: [
        {
          id: "s1",
          description: "Brake inspection",
          status: "BOOKED",
          isOverdue: false,
          scheduledDate: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          vehicle: { registrationNumber: "FLT-103", make: "Isuzu", model: "NPR-HD" },
        },
      ],
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
    });

    renderApp({
      user: {
        id: "t1",
        name: "Samira Patel",
        email: "samira.tech@fleet.local",
        role: "TECHNICIAN",
      },
      initialEntries: ["/vehicles"],
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "My Assigned Services" })
      ).toBeInTheDocument();
    });
    expect(screen.queryByText("Alerts")).not.toBeInTheDocument();
    expect(screen.getAllByText("Brake inspection").length).toBeGreaterThan(0);
  });

  it("renders Vehicles page and CSV Odometer Import modal", async () => {
    vi.spyOn(vehicleService, "list").mockResolvedValue({
      vehicles: [
        {
          id: "v1",
          registrationNumber: "FLT-101",
          make: "Ford",
          model: "Transit 250",
          year: 2022,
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
      user: { id: "m1", name: "Alex Rivera", email: "manager@fleet.local", role: "FLEET_MANAGER" },
      initialEntries: ["/vehicles"],
    });

    await waitFor(() => {
      expect(screen.getAllByText("FLT-101").length).toBeGreaterThan(0);
    });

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
      user: { id: "m1", name: "Alex Rivera", email: "manager@fleet.local", role: "FLEET_MANAGER" },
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
        cycleNumber: 1,
        isDismissed: false,
        createdAt: new Date().toISOString(),
        vehicle: {
          id: "v1",
          registrationNumber: "FLT-101",
          make: "Ford",
          model: "Transit 250",
          currentOdometer: 48200,
        },
        serviceRecord: {
          id: "s1",
          description: "90-day / 10,000 mi maintenance",
          dueSince: new Date().toISOString(),
        },
      },
    ]);

    renderApp({
      user: { id: "m1", name: "Alex Rivera", email: "manager@fleet.local", role: "FLEET_MANAGER" },
      initialEntries: ["/alerts"],
    });

    await waitFor(() => {
      expect(screen.getAllByText("FLT-101").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByRole("button", { name: /Dismiss Alert/i })[0]);
    expect(screen.getByText(/Dismiss alert for FLT-101/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Dismiss for This Cycle/i }));
    await waitFor(() => {
      expect(dismissSpy).toHaveBeenCalledWith("a1");
    });
  });
});
