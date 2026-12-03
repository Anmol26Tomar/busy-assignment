import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarClock,
  IndianRupee,
  MapPin,
  Plus,
  Radio,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { fleetOpsService } from "../services/fleetOpsService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { formatDate, formatInr, formatMiles } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { DatePickerField } from "../components/ui/DatePickerField";
import {
  InputField,
  IndianPhoneField,
  SelectField,
  TextareaField,
  extractIndianTenDigits,
  formatIndianMobile,
} from "../components/ui/FormField";
import { Modal } from "../components/ui/Modal";
import { LoadingState } from "../components/ui/Spinner";

const TABS = [
  { id: "costs", label: "Cost Reports", icon: IndianRupee },
  { id: "renewals", label: "Renewals", icon: CalendarClock },
  { id: "drivers", label: "Drivers", icon: UserCheck },
  { id: "tracking", label: "Live GPS", icon: MapPin },
  { id: "warranty", label: "Warranty & Recalls", icon: ShieldAlert },
];

const HUB_COORDINATES = [
  { name: "Delhi NCR / IMT Manesar", lat: 28.3587, lng: 76.9371 },
  { name: "Lucknow Transport Nagar", lat: 26.7606, lng: 80.8842 },
  { name: "Ahmedabad Sanand Hub", lat: 22.9901, lng: 72.3712 },
  { name: "Mumbai / JNPT Corridor", lat: 18.9518, lng: 72.949 },
  { name: "Pune Chakan MIDC", lat: 18.7606, lng: 73.7982 },
  { name: "Bengaluru Electronic City", lat: 12.8452, lng: 77.6602 },
  { name: "Chennai Oragadam Hub", lat: 12.8384, lng: 79.9481 },
];

function projectIndiaCoords(lat, lng) {
  // Project bounds: lat [7..35], lng [68..96] -> SVG viewBox 420 x 440
  const x = ((Math.min(96, Math.max(68, lng)) - 68) / 28) * 340 + 40;
  const y = ((35 - Math.min(35, Math.max(7, lat))) / 28) * 360 + 35;
  return { x, y };
}

function ExpiryBadge({ info }) {
  if (!info || info.status === "UNSET") {
    return (
      <span className="inline-flex rounded-full border border-[#63595C]/20 bg-[#F3F0EA] px-2 py-0.5 text-[11px] font-medium text-[#63595C] dark:border-[#DECDF5]/15 dark:bg-[#231F20] dark:text-[#B0A6A9]">
        Not Set
      </span>
    );
  }
  if (info.status === "EXPIRED") {
    return (
      <span className="inline-flex rounded-full border border-[#9F3A3A]/25 bg-[#FDECEC] px-2 py-0.5 text-[11px] font-medium text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
        Expired ({Math.abs(info.daysRemaining)}d ago)
      </span>
    );
  }
  if (info.status === "EXPIRING_SOON") {
    return (
      <span className="inline-flex rounded-full border border-[#C6AE82]/45 bg-[#C6AE82]/16 px-2 py-0.5 text-[11px] font-medium text-[#7B653D] dark:border-[#C6AE82]/35 dark:bg-[#C6AE82]/18 dark:text-[#E2CEAA]">
        Due in {info.daysRemaining}d
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full border border-[#4C8577]/30 bg-[#4C8577]/12 px-2 py-0.5 text-[11px] font-medium text-[#3B6A5E] dark:border-[#4C8577]/40 dark:bg-[#4C8577]/20 dark:text-[#A4CFC4]">
      Valid ({info.daysRemaining}d)
    </span>
  );
}

export function FleetHubPage() {
  const { isFleetManager } = useAuth();
  const { isDark } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TABS.some((t) => t.id === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "costs";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [costData, setCostData] = useState(null);
  const [renewalsData, setRenewalsData] = useState(null);
  const [locationsData, setLocationsData] = useState(null);
  const [warrantyData, setWarrantyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [costVehicleFilter, setCostVehicleFilter] = useState("");
  const [costMonths, setCostMonths] = useState("6");
  const [trackingFilter, setTrackingFilter] = useState("");

  // Modals
  const [complianceTarget, setComplianceTarget] = useState(null);
  const [complianceForm, setComplianceForm] = useState({
    insuranceProvider: "",
    insurancePolicyNumber: "",
    insuranceExpiryDate: "",
    registrationExpiryDate: "",
    pucExpiryDate: "",
  });

  const [driverTarget, setDriverTarget] = useState(null);
  const [driverForm, setDriverForm] = useState({
    assignedDriverName: "",
    assignedDriverPhone: "",
    assignedDriverLicense: "",
  });

  const [gpsTarget, setGpsTarget] = useState(null);
  const [gpsForm, setGpsForm] = useState({
    currentLat: "18.7606",
    currentLng: "73.7982",
    lastLocationName: "",
    trackingStatus: "Moving",
  });

  const [warrantyModalOpen, setWarrantyModalOpen] = useState(false);
  const [warrantyForm, setWarrantyForm] = useState({
    vehicleId: "",
    recordType: "WARRANTY_CLAIM",
    title: "",
    referenceNumber: "",
    status: "OPEN",
    expiresAt: "",
    odometerLimit: "",
    coverageNotes: "",
  });

  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [costs, renewals, locations, warranty] = await Promise.all([
        fleetOpsService.getCostReport({
          ...(costVehicleFilter ? { vehicleId: costVehicleFilter } : {}),
          months: Number(costMonths),
        }),
        fleetOpsService.getRenewals(),
        fleetOpsService.getLocations(),
        fleetOpsService.getWarrantyRecalls(),
      ]);
      setCostData(costs);
      setRenewalsData(renewals);
      setLocationsData(locations);
      setWarrantyData(warranty);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load Fleet Hub data"));
    } finally {
      setLoading(false);
    }
  }, [costVehicleFilter, costMonths]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function selectTab(tabId) {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  }

  async function saveCompliance(e) {
    e.preventDefault();
    if (!complianceTarget) return;
    setSaving(true);
    setFeedback("");
    try {
      await fleetOpsService.updateCompliance(complianceTarget.id, {
        insuranceProvider: complianceForm.insuranceProvider || null,
        insurancePolicyNumber: complianceForm.insurancePolicyNumber || null,
        insuranceExpiryDate: complianceForm.insuranceExpiryDate || null,
        registrationExpiryDate: complianceForm.registrationExpiryDate || null,
        pucExpiryDate: complianceForm.pucExpiryDate || null,
      });
      setComplianceTarget(null);
      setFeedback(`Updated compliance dates for ${complianceTarget.registrationNumber}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update compliance dates"));
    } finally {
      setSaving(false);
    }
  }

  async function saveDriver(e) {
    e.preventDefault();
    if (!driverTarget) return;
    const phoneDigits = extractIndianTenDigits(driverForm.assignedDriverPhone);
    if (driverForm.assignedDriverPhone.trim() && phoneDigits.length !== 10) {
      setError("Driver mobile number must be 10 digits (+91 fixed).");
      return;
    }
    setSaving(true);
    setFeedback("");
    try {
      await fleetOpsService.updateDriver(driverTarget.id, {
        assignedDriverName: driverForm.assignedDriverName.trim() || null,
        assignedDriverPhone: phoneDigits ? formatIndianMobile(phoneDigits) : null,
        assignedDriverLicense: driverForm.assignedDriverLicense.trim() || null,
      });
      setDriverTarget(null);
      setFeedback(`Updated driver assignment for ${driverTarget.registrationNumber}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update driver assignment"));
    } finally {
      setSaving(false);
    }
  }

  async function clearDriver() {
    if (!driverTarget) return;
    setSaving(true);
    try {
      await fleetOpsService.updateDriver(driverTarget.id, {
        assignedDriverName: null,
        assignedDriverPhone: null,
        assignedDriverLicense: null,
      });
      setDriverTarget(null);
      setFeedback(`Cleared assigned driver for ${driverTarget.registrationNumber}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to clear driver assignment"));
    } finally {
      setSaving(false);
    }
  }

  async function saveGpsPing(e) {
    e.preventDefault();
    if (!gpsTarget) return;
    setSaving(true);
    setFeedback("");
    try {
      await fleetOpsService.updateLocation(gpsTarget.id, {
        currentLat: Number(gpsForm.currentLat),
        currentLng: Number(gpsForm.currentLng),
        lastLocationName: gpsForm.lastLocationName.trim(),
        trackingStatus: gpsForm.trackingStatus,
      });
      setGpsTarget(null);
      setFeedback(`Updated live GPS ping for ${gpsTarget.registrationNumber}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update GPS location"));
    } finally {
      setSaving(false);
    }
  }

  async function saveWarrantyRecord(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");
    try {
      await fleetOpsService.createWarrantyRecall({
        vehicleId: warrantyForm.vehicleId,
        recordType: warrantyForm.recordType,
        title: warrantyForm.title.trim(),
        referenceNumber: warrantyForm.referenceNumber.trim(),
        status: warrantyForm.status,
        expiresAt: warrantyForm.expiresAt || null,
        odometerLimit: warrantyForm.odometerLimit ? Number(warrantyForm.odometerLimit) : null,
        coverageNotes: warrantyForm.coverageNotes.trim() || null,
      });
      setWarrantyModalOpen(false);
      setWarrantyForm({
        vehicleId: "",
        recordType: "WARRANTY_CLAIM",
        title: "",
        referenceNumber: "",
        status: "OPEN",
        expiresAt: "",
        odometerLimit: "",
        coverageNotes: "",
      });
      setFeedback("Logged warranty / recall tracking record.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to log warranty/recall record"));
    } finally {
      setSaving(false);
    }
  }

  async function handleWarrantyTransition(record, nextStatus) {
    setFeedback("");
    try {
      await fleetOpsService.updateWarrantyRecallStatus(record.id, { status: nextStatus });
      setFeedback(`Updated ${record.referenceNumber} status to ${nextStatus.replace("_", " ")}.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update warranty/recall status"));
    }
  }

  if (loading && !costData) return <LoadingState message="Loading Fleet Hub..." />;

  const vehiclesList = locationsData?.vehicles || [];
  const filteredLocations = trackingFilter
    ? vehiclesList.filter((v) => v.trackingStatus === trackingFilter)
    : vehiclesList;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            Fleet Hub &amp; Compliance
          </h1>
          <p className="mt-1 text-sm text-[#63595C] dark:text-[#B0A6A9]">
            Total cost reporting, statutory renewals, driver rosters, corridor GPS tracking, and OEM recalls.
          </p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex flex-wrap gap-1.5 rounded-md border border-[#63595C]/15 bg-[#F3F0EA] p-1.5 dark:border-[#DECDF5]/12 dark:bg-[#191617]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#4C8577] text-white shadow-xs"
                  : "text-[#63595C] hover:bg-white/70 hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#231F20] dark:hover:text-[#F5F2EC]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-[4px] border border-[#4C8577]/25 bg-[#4C8577]/10 px-4 py-2.5 text-sm text-[#2D554B] dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15 dark:text-[#BCE0D6]">
          {feedback}
        </div>
      )}

      {/* TAB 1: COST REPORTING */}
      {activeTab === "costs" && costData && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3 lg:w-auto lg:flex-1">
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Total Fleet Spend
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#241F21] dark:text-[#F5F2EC]">
                    {formatInr(costData.summary.totalFleetSpendInr)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">Fuel + Labor + Parts ({costMonths}m)</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Fuel Expenditure
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#241F21] dark:text-[#F5F2EC]">
                    {formatInr(costData.summary.totalFuelSpendInr)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">Diesel, Petrol &amp; CNG logs</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Shop Maintenance Spend
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-[#241F21] dark:text-[#F5F2EC]">
                    {formatInr(costData.summary.totalMaintenanceSpendInr)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">Technician bay labor &amp; OEM parts</p>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Monthly Operating Cost Breakdown (INR)</CardTitle>
                <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                  Stacked Fuel, Bay Labor, and Spare Parts expenditure over time.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter costs by vehicle"
                  value={costVehicleFilter}
                  onChange={(e) => setCostVehicleFilter(e.target.value)}
                  className="h-8 rounded-[4px] border border-[#63595C]/20 bg-white px-2.5 text-xs text-[#241F21] focus:border-[#4C8577] focus:outline-none dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC]"
                >
                  <option value="">All Fleet Vehicles</option>
                  {vehiclesList.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} · {v.model}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Cost reporting timeframe"
                  value={costMonths}
                  onChange={(e) => setCostMonths(e.target.value)}
                  className="h-8 rounded-[4px] border border-[#63595C]/20 bg-white px-2.5 text-xs text-[#241F21] focus:border-[#4C8577] focus:outline-none dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC]"
                >
                  <option value="3">Last 3 Months</option>
                  <option value="6">Last 6 Months</option>
                  <option value="12">Last 12 Months</option>
                </select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costData.monthlyTrend} margin={{ top: 12, right: 12, left: 6, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#2A2527" : "#EAE6DF"} vertical={false} />
                    <XAxis
                      dataKey="monthLabel"
                      tick={{ fontSize: 11, fill: isDark ? "#B0A6A9" : "#63595C" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: isDark ? "#B0A6A9" : "#63595C" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val, name) => [formatInr(val), name]}
                      contentStyle={{
                        backgroundColor: isDark ? "#1D1A1B" : "#FAF9F6",
                        borderColor: isDark ? "rgba(222,205,245,0.14)" : "rgba(99,89,92,0.16)",
                        color: isDark ? "#F5F2EC" : "#241F21",
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      dataKey="fuelCostInr"
                      name="Fuel"
                      stackId="tco"
                      fill={isDark ? "#5E9B8C" : "#4C8577"}
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="laborCostInr"
                      name="Bay Labor"
                      stackId="tco"
                      fill={isDark ? "#C6AE82" : "#B39662"}
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="partsCostInr"
                      name="Spare Parts"
                      stackId="tco"
                      fill={isDark ? "#DECDF5" : "#63595C"}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Per-Vehicle Total Cost of Ownership (TCO)</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
                  <tr>
                    <th className="px-5 py-3">Vehicle</th>
                    <th className="px-4 py-3 text-right">Fuel</th>
                    <th className="px-4 py-3 text-right">Labor</th>
                    <th className="px-4 py-3 text-right">Parts</th>
                    <th className="px-4 py-3 text-right">Total Spend</th>
                    <th className="px-4 py-3 text-right">Tracked Distance</th>
                    <th className="px-5 py-3 text-right">Cost / km</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                  {costData.vehicleCosts.map((vc) => (
                    <tr key={vc.vehicleId} className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5">
                      <td className="px-5 py-3">
                        <Link
                          to={`/vehicles/${vc.vehicleId}`}
                          className="font-mono text-xs font-semibold text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
                        >
                          {vc.registrationNumber}
                        </Link>
                        <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                          {vc.make} {vc.model}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {formatInr(vc.fuelCostInr)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {formatInr(vc.laborCostInr)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {formatInr(vc.partsCostInr)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInr(vc.totalCostInr)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#63595C] dark:text-[#B0A6A9]">
                        {formatMiles(vc.trackedTripKm)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                        {vc.costPerKm !== null ? `₹${vc.costPerKm.toFixed(2)}/km` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: INSURANCE, REGISTRATION & PUC RENEWALS */}
      {activeTab === "renewals" && renewalsData && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">Tracked Fleet</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#241F21] dark:text-[#F5F2EC]">{renewalsData.summary.totalVehicles}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9F3A3A] dark:text-[#FCA5A5]">
                  Expired Docs
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#9F3A3A] dark:text-[#FCA5A5]">
                  {renewalsData.summary.expiredCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7141] dark:text-[#E2CEAA]">
                  Expiring (&lt;= 30d)
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#8C7141] dark:text-[#E2CEAA]">
                  {renewalsData.summary.expiringSoonCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4C8577] dark:text-[#7BB5A7]">
                  Compliant
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#4C8577] dark:text-[#7BB5A7]">
                  {renewalsData.summary.compliantCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Statutory Insurance, Registration (RC) &amp; PUC Renewals</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
                  <tr>
                    <th className="px-5 py-3">Vehicle &amp; Hub</th>
                    <th className="px-4 py-3">Motor Insurance</th>
                    <th className="px-4 py-3">Registration (RC)</th>
                    <th className="px-4 py-3">PUC Certificate</th>
                    {isFleetManager && <th className="px-5 py-3 text-right">Manage</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                  {renewalsData.reminders.map((r) => (
                    <tr key={r.id} className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5">
                      <td className="px-5 py-3">
                        <Link
                          to={`/vehicles/${r.id}`}
                          className="font-mono text-xs font-semibold text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
                        >
                          {r.registrationNumber}
                        </Link>
                        <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                          {r.make} {r.model} · {r.hubLocation || "Regional Hub"}
                        </div>
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <ExpiryBadge info={r.insuranceStatus} />
                        <div className="text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                          {r.insuranceProvider || "—"} · {formatDate(r.insuranceExpiryDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <ExpiryBadge info={r.registrationStatus} />
                        <div className="text-[11px] text-[#63595C] dark:text-[#B0A6A9]">{formatDate(r.registrationExpiryDate)}</div>
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <ExpiryBadge info={r.pucStatus} />
                        <div className="text-[11px] text-[#63595C] dark:text-[#B0A6A9]">{formatDate(r.pucExpiryDate)}</div>
                      </td>
                      {isFleetManager && (
                        <td className="px-5 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setComplianceTarget(r);
                              setComplianceForm({
                                insuranceProvider: r.insuranceProvider || "",
                                insurancePolicyNumber: r.insurancePolicyNumber || "",
                                insuranceExpiryDate: r.insuranceExpiryDate
                                  ? String(r.insuranceExpiryDate).slice(0, 10)
                                  : "",
                                registrationExpiryDate: r.registrationExpiryDate
                                  ? String(r.registrationExpiryDate).slice(0, 10)
                                  : "",
                                pucExpiryDate: r.pucExpiryDate
                                  ? String(r.pucExpiryDate).slice(0, 10)
                                  : "",
                              });
                            }}
                          >
                            Update Dates
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: DRIVER ASSIGNMENT ROSTER */}
      {activeTab === "drivers" && locationsData && (
        <Card>
          <CardHeader>
            <CardTitle>Primary Driver Assignment Roster</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
                <tr>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-4 py-3">Assigned Driver</th>
                  <th className="px-4 py-3">Driver Contact</th>
                  <th className="px-4 py-3">Odometer &amp; Hub</th>
                  {isFleetManager && <th className="px-5 py-3 text-right">Assignment</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                {vehiclesList.map((v) => (
                  <tr key={v.id} className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5">
                    <td className="px-5 py-3">
                      <Link
                        to={`/vehicles/${v.id}`}
                        className="font-mono text-xs font-semibold text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
                      >
                        {v.registrationNumber}
                      </Link>
                      <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {v.make} {v.model}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {v.assignedDriverName ? (
                        <span className="font-medium text-[#241F21] dark:text-[#F5F2EC]">
                          {v.assignedDriverName}
                        </span>
                      ) : (
                        <span className="text-xs italic text-[#63595C]/70 dark:text-[#B0A6A9]/70">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {v.assignedDriverPhone || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      <span className="font-mono">{formatMiles(v.currentOdometer)}</span>
                      <span className="text-[#63595C]/65 dark:text-[#B0A6A9]/65"> · {v.hubLocation || "Regional Hub"}</span>
                    </td>
                    {isFleetManager && (
                      <td className="px-5 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setDriverTarget(v);
                            setDriverForm({
                              assignedDriverName: v.assignedDriverName || "",
                              assignedDriverPhone: v.assignedDriverPhone || "",
                              assignedDriverLicense: "",
                            });
                          }}
                        >
                          {v.assignedDriverName ? "Reassign" : "Assign Driver"}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: LIVE GPS TRACKING */}
      {activeTab === "tracking" && locationsData && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Corridor Coordinate Map */}
            <Card className="lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>India Fleet Corridor Telemetry</CardTitle>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {locationsData.summary.trackedCount} tracked · {locationsData.summary.movingCount} moving ·{" "}
                    {locationsData.summary.inBayCount} in bay
                  </p>
                </div>
                <Radio className="h-4 w-4 text-[#4C8577] dark:text-[#7BB5A7]" />
              </CardHeader>
              <CardContent>
                <div className="relative overflow-hidden rounded-md border border-[#63595C]/15 bg-[#FAF9F6] p-3 dark:border-[#DECDF5]/12 dark:bg-[#151314]">
                  <svg viewBox="0 0 420 440" className="h-72 w-full">
                    {/* Reference grid lines */}
                    {[90, 170, 250, 330].map((pos) => (
                      <g key={pos}>
                        <line
                          x1={pos}
                          y1="20"
                          x2={pos}
                          y2="420"
                          stroke={isDark ? "#2A2527" : "#EAE6DF"}
                          strokeDasharray="3 3"
                        />
                        <line
                          x1="20"
                          y1={pos}
                          x2="400"
                          y2={pos}
                          stroke={isDark ? "#2A2527" : "#EAE6DF"}
                          strokeDasharray="3 3"
                        />
                      </g>
                    ))}
                    {/* Approximate India Freight Quadrilateral */}
                    <polygon
                      points="155,48 240,85 320,165 215,380 120,275 85,175 110,95"
                      fill={isDark ? "#1D1A1B" : "#FFFFFF"}
                      stroke={isDark ? "#3f3f46" : "#d6d3d1"}
                      strokeWidth="1.5"
                    />
                    {filteredLocations
                      .filter((v) => v.currentLat !== null && v.currentLng !== null)
                      .map((v) => {
                        const { x, y } = projectIndiaCoords(v.currentLat, v.currentLng);
                        const pinColor =
                          v.trackingStatus === "Moving"
                            ? "#4C8577"
                            : v.trackingStatus === "In Service Bay"
                              ? "#C6AE82"
                              : "#64748b";
                        return (
                          <g key={v.id}>
                            <circle cx={x} cy={y} r="10" fill={pinColor} opacity="0.2" />
                            <circle cx={x} cy={y} r="4.5" fill={pinColor} stroke="#ffffff" strokeWidth="1.5" />
                            <text
                              x={x + 8}
                              y={y + 3}
                              fontSize="9"
                              fontFamily="monospace"
                              fill={isDark ? "#E8E2DA" : "#241F21"}
                            >
                              {v.registrationNumber.slice(0, 7)}
                            </text>
                          </g>
                        );
                      })}
                  </svg>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#4C8577]" /> Moving
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#C6AE82]" /> In Service Bay
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#63595C]" /> Idle / Parked
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Telemetry Table */}
            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>Active Unit Coordinates</CardTitle>
                <select
                  aria-label="Filter GPS status"
                  value={trackingFilter}
                  onChange={(e) => setTrackingFilter(e.target.value)}
                  className="h-8 rounded-[4px] border border-[#63595C]/20 bg-white px-2.5 text-xs text-[#241F21] focus:border-[#4C8577] focus:outline-none dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC]"
                >
                  <option value="">All Statuses</option>
                  <option value="Moving">Moving</option>
                  <option value="Idle">Idle</option>
                  <option value="In Service Bay">In Service Bay</option>
                  <option value="Parked at Hub">Parked at Hub</option>
                </select>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
                    <tr>
                      <th className="px-4 py-3">Vehicle</th>
                      <th className="px-4 py-3">Last Known Location</th>
                      <th className="px-4 py-3">State</th>
                      <th className="px-4 py-3 text-right">Ping</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                    {filteredLocations.map((v) => (
                      <tr key={v.id} className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5">
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold text-[#241F21] dark:text-[#F5F2EC]">{v.registrationNumber}</div>
                          <div className="text-[11px] text-[#63595C] dark:text-[#B0A6A9]">{v.assignedDriverName || "No driver"}</div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="text-[#241F21] dark:text-[#E8E2DA]">
                            {v.lastLocationName || v.hubLocation || "Pending GPS sync"}
                          </div>
                          {v.currentLat !== null && (
                            <div className="font-mono text-[11px] text-[#63595C]/75 dark:text-[#B0A6A9]/75">
                              {v.currentLat.toFixed(4)}, {v.currentLng.toFixed(4)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full border border-[#63595C]/15 bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#241F21] dark:border-[#DECDF5]/15 dark:bg-[#231F20] dark:text-[#E8E2DA]">
                            {v.trackingStatus || "Idle"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setGpsTarget(v);
                              setGpsForm({
                                currentLat: v.currentLat != null ? String(v.currentLat) : "18.7606",
                                currentLng: v.currentLng != null ? String(v.currentLng) : "73.7982",
                                lastLocationName: v.lastLocationName || v.hubLocation || "",
                                trackingStatus: v.trackingStatus || "Moving",
                              });
                            }}
                          >
                            Update Ping
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 5: WARRANTY & RECALLS */}
      {activeTab === "warranty" && warrantyData && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3 lg:flex-1">
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Open OEM Recalls
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#9F3A3A] dark:text-[#FCA5A5]">
                    {warrantyData.summary.openRecallsCount}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Open Warranty Claims
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#8C7141] dark:text-[#E2CEAA]">
                    {warrantyData.summary.openClaimsCount}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Vehicles Under Active Warranty
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#4C8577] dark:text-[#7BB5A7]">
                    {warrantyData.summary.activeWarrantyVehicles}
                  </p>
                </CardContent>
              </Card>
            </div>
            {isFleetManager && (
              <Button
                onClick={() => {
                  setWarrantyForm((prev) => ({
                    ...prev,
                    vehicleId: vehiclesList[0]?.id || "",
                  }));
                  setWarrantyModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Log Recall / Claim
              </Button>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Active Recalls &amp; Warranty Claims</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
                  <tr>
                    <th className="px-5 py-3">Reference &amp; Type</th>
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Campaign / Claim Details</th>
                    <th className="px-4 py-3">Status</th>
                    {isFleetManager && <th className="px-5 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                  {warrantyData.records.map((rec) => (
                    <tr key={rec.id} className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5">
                      <td className="px-5 py-3">
                        <div className="font-mono text-xs font-semibold text-[#241F21] dark:text-[#F5F2EC]">{rec.referenceNumber}</div>
                        <span className="mt-0.5 inline-block rounded bg-[#DECDF5]/35 px-1.5 py-0.5 text-[10px] font-medium text-[#4E425F] dark:bg-[#DECDF5]/15 dark:text-[#DECDF5]">
                          {rec.recordType === "MANUFACTURER_RECALL" ? "OEM Recall" : "Warranty Claim"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-mono font-semibold text-[#241F21] dark:text-[#F5F2EC]">{rec.vehicle?.registrationNumber}</span>
                        <div className="text-[#63595C] dark:text-[#B0A6A9]">
                          {rec.vehicle?.make} {rec.vehicle?.model}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-[#241F21] dark:text-[#F5F2EC]">{rec.title}</div>
                        {rec.coverageNotes && (
                          <div className="mt-0.5 text-[#63595C] dark:text-[#B0A6A9]">{rec.coverageNotes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${rec.status === "RESOLVED"
                            ? "border-[#4C8577]/30 bg-[#4C8577]/12 text-[#3B6A5E] dark:border-[#4C8577]/40 dark:bg-[#4C8577]/20 dark:text-[#A4CFC4]"
                            : rec.status === "IN_PROGRESS"
                              ? "border-[#DECDF5]/65 bg-[#DECDF5]/35 text-[#4E425F] dark:border-[#DECDF5]/25 dark:bg-[#DECDF5]/14 dark:text-[#DECDF5]"
                              : "border-[#C6AE82]/45 bg-[#C6AE82]/16 text-[#7B653D] dark:border-[#C6AE82]/35 dark:bg-[#C6AE82]/18 dark:text-[#E2CEAA]"
                            }`}
                        >
                          {rec.status.replace("_", " ")}
                        </span>
                      </td>
                      {isFleetManager && (
                        <td className="px-5 py-3 text-right">
                          {rec.status !== "RESOLVED" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleWarrantyTransition(rec, "RESOLVED")}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Mark Resolved
                            </Button>
                          ) : (
                            <span className="text-xs text-zinc-400">Closed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Modal: Update Compliance Dates */}
      <Modal
        isOpen={Boolean(complianceTarget)}
        onClose={() => setComplianceTarget(null)}
        title={`Update Compliance — ${complianceTarget?.registrationNumber || ""}`}
      >
        <form onSubmit={saveCompliance} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputField
              id="insuranceProvider"
              label="Insurance Provider"
              value={complianceForm.insuranceProvider}
              onChange={(e) => setComplianceForm({ ...complianceForm, insuranceProvider: e.target.value })}
            />
            <InputField
              id="insurancePolicyNumber"
              label="Policy Number"
              value={complianceForm.insurancePolicyNumber}
              onChange={(e) => setComplianceForm({ ...complianceForm, insurancePolicyNumber: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <DatePickerField
              id="insuranceExpiryDate"
              label="Insurance Expiry"
              value={complianceForm.insuranceExpiryDate}
              onChange={(val) => setComplianceForm({ ...complianceForm, insuranceExpiryDate: val })}
            />
            <DatePickerField
              id="registrationExpiryDate"
              label="RC Expiry"
              value={complianceForm.registrationExpiryDate}
              onChange={(val) => setComplianceForm({ ...complianceForm, registrationExpiryDate: val })}
            />
            <DatePickerField
              id="pucExpiryDate"
              label="PUC Expiry"
              value={complianceForm.pucExpiryDate}
              onChange={(val) => setComplianceForm({ ...complianceForm, pucExpiryDate: val })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setComplianceTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Compliance
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign / Reassign Driver */}
      <Modal
        isOpen={Boolean(driverTarget)}
        onClose={() => setDriverTarget(null)}
        title={`Assign Driver — ${driverTarget?.registrationNumber || ""}`}
      >
        <form onSubmit={saveDriver} className="space-y-4">
          <InputField
            id="assignedDriverName"
            label="Driver Full Name"
            placeholder="Vikram Jadhav"
            value={driverForm.assignedDriverName}
            onChange={(e) => setDriverForm({ ...driverForm, assignedDriverName: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <IndianPhoneField
              id="assignedDriverPhone"
              label="Mobile number"
              value={driverForm.assignedDriverPhone}
              onChange={(val) => setDriverForm({ ...driverForm, assignedDriverPhone: val })}
            />
            <InputField
              id="assignedDriverLicense"
              label="DL Number"
              placeholder="MH12-2019-0482192"
              value={driverForm.assignedDriverLicense}
              onChange={(e) => setDriverForm({ ...driverForm, assignedDriverLicense: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            {driverTarget?.assignedDriverName ? (
              <Button type="button" variant="outline" onClick={clearDriver} disabled={saving}>
                Clear Driver
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setDriverTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Assignment
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal: Update GPS Location Ping */}
      <Modal
        isOpen={Boolean(gpsTarget)}
        onClose={() => setGpsTarget(null)}
        title={`Update Live GPS — ${gpsTarget?.registrationNumber || ""}`}
      >
        <form onSubmit={saveGpsPing} className="space-y-4">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Quick Hub Preset
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HUB_COORDINATES.map((hub) => (
                <button
                  key={hub.name}
                  type="button"
                  onClick={() =>
                    setGpsForm((prev) => ({
                      ...prev,
                      currentLat: String(hub.lat),
                      currentLng: String(hub.lng),
                      lastLocationName: hub.name,
                    }))
                  }
                  className="rounded-[4px] border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {hub.name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              id="currentLat"
              label="Latitude"
              type="number"
              step="0.0001"
              value={gpsForm.currentLat}
              onChange={(e) => setGpsForm({ ...gpsForm, currentLat: e.target.value })}
              required
            />
            <InputField
              id="currentLng"
              label="Longitude"
              type="number"
              step="0.0001"
              value={gpsForm.currentLng}
              onChange={(e) => setGpsForm({ ...gpsForm, currentLng: e.target.value })}
              required
            />
          </div>
          <InputField
            id="lastLocationName"
            label="Location / Highway Label"
            value={gpsForm.lastLocationName}
            onChange={(e) => setGpsForm({ ...gpsForm, lastLocationName: e.target.value })}
            required
          />
          <SelectField
            id="trackingStatus"
            label="Vehicle Telemetry State"
            value={gpsForm.trackingStatus}
            onChange={(e) => setGpsForm({ ...gpsForm, trackingStatus: e.target.value })}
          >
            <option value="Moving">Moving</option>
            <option value="Idle">Idle</option>
            <option value="In Service Bay">In Service Bay</option>
            <option value="Parked at Hub">Parked at Hub</option>
          </SelectField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGpsTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Send Ping
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Log Warranty Claim / Manufacturer Recall */}
      <Modal
        isOpen={warrantyModalOpen}
        onClose={() => setWarrantyModalOpen(false)}
        title="Log Warranty Claim or Recall"
      >
        <form onSubmit={saveWarrantyRecord} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
              id="wrVehicle"
              label="Vehicle"
              value={warrantyForm.vehicleId}
              onChange={(e) => setWarrantyForm({ ...warrantyForm, vehicleId: e.target.value })}
              required
            >
              {vehiclesList.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} · {v.model}
                </option>
              ))}
            </SelectField>
            <SelectField
              id="wrType"
              label="Record Type"
              value={warrantyForm.recordType}
              onChange={(e) => setWarrantyForm({ ...warrantyForm, recordType: e.target.value })}
            >
              <option value="WARRANTY_CLAIM">Warranty Claim</option>
              <option value="MANUFACTURER_RECALL">Manufacturer Recall</option>
            </SelectField>
          </div>
          <InputField
            id="wrTitle"
            label="Campaign / Claim Title"
            placeholder="EGR Valve Replacement Claim"
            value={warrantyForm.title}
            onChange={(e) => setWarrantyForm({ ...warrantyForm, title: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputField
              id="wrRef"
              label="Reference Number"
              placeholder="TML-WC-2026-991"
              value={warrantyForm.referenceNumber}
              onChange={(e) => setWarrantyForm({ ...warrantyForm, referenceNumber: e.target.value })}
              required
            />
            <DatePickerField
              id="wrExpiresAt"
              label="Coverage Expiry"
              value={warrantyForm.expiresAt}
              onChange={(val) => setWarrantyForm({ ...warrantyForm, expiresAt: val })}
            />
          </div>
          <TextareaField
            id="wrNotes"
            label="Coverage Notes"
            rows={2}
            value={warrantyForm.coverageNotes}
            onChange={(e) => setWarrantyForm({ ...warrantyForm, coverageNotes: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setWarrantyModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
