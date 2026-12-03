import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { FallingLeaves } from "falling-leaves/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dashboardService } from "../services/alertService";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { LoadingState } from "../components/ui/Spinner";
import { VehicleShowcase3D } from "../components/three/VehicleShowcase3D";

const STATUS_ROWS = [
  { key: "DUE", label: "Due", barColor: "bg-[#C6AE82]" },
  { key: "BOOKED", label: "Booked", barColor: "bg-[#9E87C2] dark:bg-[#DECDF5]" },
  { key: "IN_SERVICE", label: "In Service", barColor: "bg-[#63595C] dark:bg-[#A69C9F]" },
  { key: "COMPLETED", label: "Completed", barColor: "bg-[#4C8577]" },
];

export function DashboardPage() {
  const { isFleetManager } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingTechs, setPendingTechs] = useState([]);
  const [verifyingId, setVerifyingId] = useState("");
  const [verificationFeedback, setVerificationFeedback] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const [summary, pending] = await Promise.all([
        dashboardService.getSummary(),
        isFleetManager ? authService.listPendingTechnicians().catch(() => []) : Promise.resolve([]),
      ]);
      setData(summary);
      setPendingTechs(pending);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load dashboard"));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTechnician(tech, approve) {
    setVerifyingId(tech.id);
    setVerificationFeedback("");
    try {
      if (approve) {
        await authService.approveTechnician(tech.id);
        setVerificationFeedback(`Verified ${tech.name}. They can now sign in to the technician workspace.`);
      } else {
        await authService.rejectTechnician(tech.id);
        setVerificationFeedback(`Declined registration for ${tech.name}.`);
      }
      await loadDashboard();
    } catch (err) {
      setVerificationFeedback(extractErrorMessage(err, "Failed to update verification status"));
    } finally {
      setVerifyingId("");
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <LoadingState message="Loading dashboard..." />;

  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
        {error}
      </div>
    );
  }

  const { headline, statusBreakdown, technicianBreakdown, weeklyCompletions } = data;
  const totalStatusCount = Object.values(statusBreakdown).reduce((a, b) => a + b, 0);

  const kpis = [
    {
      label: "VEHICLES DUE",
      value: headline.vehiclesDue,
      hint: "Interval reached, awaiting booking",
      to: "/services?status=DUE",
      danger: false,
    },
    {
      label: "CURRENTLY IN SERVICE",
      value: headline.vehiclesInService,
      hint: "Active on shop floor",
      to: "/services?status=IN_SERVICE",
      danger: false,
    },
    {
      label: "COMPLETED THIS WEEK",
      value: headline.servicesCompletedThisWeek,
      hint: "Intervals reset since Monday",
      to: "/services?status=COMPLETED",
      danger: false,
    },
    {
      label: "VEHICLES OVERDUE",
      value: headline.vehiclesOverdue,
      hint: "Past grace period unbooked",
      to: isFleetManager ? "/alerts" : "/my-services",
      danger: headline.vehiclesOverdue > 0,
    },
  ];

  const weeklyChartData = weeklyCompletions.map((w) => {
    let label = w.weekLabel.slice(5);
    try {
      label = format(parseISO(w.weekLabel), "MMM d");
    } catch {
      // Fallback to MM-DD
    }
    return {
      week: label,
      completed: w.count,
    };
  });

  const techChartData = technicianBreakdown.map((t) => ({
    name: t.name.split(" ")[0],
    fullName: t.name,
    Due: t.due,
    Booked: t.booked,
    "In Service": t.inService,
    Completed: t.completed,
  }));

  const activeBarColor = isDark ? "#5E9B8C" : "#4C8577";
  const zeroBarColor = isDark ? "#2A2527" : "#EAE6DF";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            {isFleetManager ? "Fleet Maintenance Overview" : "My Maintenance Overview"}
          </h1>
          <p className="mt-0.5 text-xs text-[#63595C] sm:text-sm dark:text-[#B0A6A9]">
            Real-time service interval status, shop throughput, and technician workload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={isFleetManager ? "/services" : "/my-services"}>
            <Button variant="outline" size="sm">
              View Service Records
            </Button>
          </Link>
          {isFleetManager && (
            <Link to="/vehicles">
              <Button size="sm">Manage Vehicles</Button>
            </Link>
          )}
        </div>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} to={kpi.to} className="group block">
            <Card className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C6AE82]/60 dark:hover:border-[#C6AE82]/45">
              <CardContent className="p-4 sm:p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                  {kpi.label}
                </p>
                <p
                  className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${kpi.danger
                    ? "text-[#9F3A3A] dark:text-[#FCA5A5]"
                    : "text-[#241F21] dark:text-[#F5F2EC]"
                    }`}
                >
                  {kpi.value}
                </p>
                <p className="mt-1.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                  {kpi.hint}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {isFleetManager && (pendingTechs.length > 0 || verificationFeedback) && (
        <Card className="border-[#C6AE82]/40 bg-[#FAF7F0]/70 dark:border-[#C6AE82]/25 dark:bg-[#1D1A1B]">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Pending Technician Verifications</CardTitle>
              <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                New technician registrations remain locked until you verify their profile.
              </p>
            </div>
            <span className="rounded-full border border-[#C6AE82]/45 bg-[#C6AE82]/15 px-2.5 py-0.5 font-mono text-xs font-medium text-[#7B653D] dark:border-[#C6AE82]/35 dark:bg-[#C6AE82]/15 dark:text-[#E2CEAA]">
              {pendingTechs.length} pending
            </span>
          </CardHeader>
          <CardContent className="space-y-3">
            {verificationFeedback && (
              <div className="rounded-[4px] border border-[#4C8577]/25 bg-[#4C8577]/10 px-3 py-2 text-xs text-[#2D554B] dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15 dark:text-[#BCE0D6]">
                {verificationFeedback}
              </div>
            )}

            {pendingTechs.length > 0 && (
              <div className="divide-y divide-[#63595C]/12 rounded-md border border-[#63595C]/14 bg-white dark:divide-[#DECDF5]/10 dark:border-[#DECDF5]/12 dark:bg-[#151314]">
                {pendingTechs.map((tech) => (
                  <div
                    key={tech.id}
                    className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#241F21] dark:text-[#F5F2EC]">
                          {tech.name}
                        </span>
                        {tech.employeeId && (
                          <span className="rounded bg-[#DECDF5]/35 px-1.5 py-0.5 font-mono text-[10px] text-[#4E425F] dark:bg-[#DECDF5]/15 dark:text-[#DECDF5]">
                            {tech.employeeId}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {tech.email}
                        {tech.phone ? ` · ${tech.phone}` : ""}
                      </p>
                      <p className="text-xs text-[#63595C] dark:text-[#D1C8CA]">
                        {tech.specialty || "General Fleet Maintenance"}
                        {tech.experienceYears != null ? ` (${tech.experienceYears} yrs exp)` : ""}
                        {tech.location ? ` · ${tech.location}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={verifyingId === tech.id}
                        onClick={() => handleVerifyTechnician(tech, false)}
                      >
                        Decline
                      </Button>
                      <Button
                        size="sm"
                        loading={verifyingId === tech.id}
                        onClick={() => handleVerifyTechnician(tech, true)}
                      >
                        Verify &amp; Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 8-week completion chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Services Completed per Week (Last 8 Weeks)</CardTitle>
            <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
              Weekly cadence
            </span>
          </CardHeader>
          <CardContent>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyChartData}
                  margin={{ top: 22, right: 8, left: 8, bottom: 4 }}
                >
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: isDark ? "#a1a1aa" : "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis hide allowDecimals={false} domain={[0, "dataMax + 1"]} />
                  <Tooltip
                    cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)" }}
                    contentStyle={{
                      backgroundColor: isDark ? "#1D1A1B" : "#FAF9F6",
                      borderColor: isDark ? "rgba(222,205,245,0.14)" : "rgba(99,89,92,0.16)",
                      color: isDark ? "#F5F2EC" : "#241F21",
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed Services"
                    radius={[5, 5, 2, 2]}
                    maxBarSize={44}
                    minPointSize={6}
                  >
                    {weeklyChartData.map((entry) => (
                      <Cell
                        key={entry.week}
                        fill={entry.completed > 0 ? activeBarColor : zeroBarColor}
                      />
                    ))}
                    <LabelList
                      dataKey="completed"
                      position="top"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        fill: isDark ? "#d4d4d8" : "#3f3f46",
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status breakdown */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Records by Status</CardTitle>
            <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
              {totalStatusCount} total
            </span>
          </CardHeader>
          <CardContent className="space-y-4">
            {STATUS_ROWS.map((row) => {
              const count = statusBreakdown[row.key] || 0;
              const pct = totalStatusCount > 0 ? Math.round((count / totalStatusCount) * 100) : 0;
              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {row.label}
                    </span>
                    <span className="font-mono text-zinc-500 tabular-nums dark:text-zinc-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE6DF] dark:bg-[#2A2527]">
                    <div
                      className={`h-full rounded-full ${row.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Technician workload chart + 3D fleet bay showcase */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Technician Workload Chart</CardTitle>
            <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
              Active vs completed
            </span>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={techChartData}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#2A2527" : "#EAE6DF"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: isDark ? "#a1a1aa" : "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: isDark ? "#a1a1aa" : "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#1D1A1B" : "#FAF9F6",
                      borderColor: isDark ? "rgba(222,205,245,0.14)" : "rgba(99,89,92,0.16)",
                      color: isDark ? "#F5F2EC" : "#241F21",
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Due" stackId="a" fill="#C6AE82" />
                  <Bar dataKey="Booked" stackId="a" fill={isDark ? "#DECDF5" : "#9E87C2"} />
                  <Bar dataKey="In Service" stackId="a" fill={isDark ? "#94898C" : "#63595C"} />
                  <Bar
                    dataKey="Completed"
                    stackId="a"
                    fill="#4C8577"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="relative flex items-center justify-center overflow-hidden rounded-md">
          <FallingLeaves
            count={16}
            size={[9, 16]}
            speed={[0.45, 1.05]}
            wind={[-0.65, 0.2]}
            sway={[0.3, 0.8]}
            rotationSpeed={[-1.2, 1.2]}
            opacity={isDark ? 0.56 : 0.72}
            shapes={["maple", "ginkgo", "oak", "birch"]}
            colors={
              isDark
                ? ["#C6AE82", "#D8C196", "#64A696", "#DECDF5"]
                : ["#C6AE82", "#B3945E", "#4C8577", "#9C7949"]
            }
            zIndex={15}
          />
          <VehicleShowcase3D
            className="h-64 w-full"
            ariaLabel="Interactive 3D fleet showcase vehicle"
          />
        </div>
      </div>

      {/* Technician & Worker Roster Breakdown */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Technician Breakdown</CardTitle>
          <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
            {technicianBreakdown.length} technician(s)
          </span>
        </CardHeader>

        {/* Mobile/tablet card list */}
        <div className="divide-y divide-[#63595C]/12 md:hidden dark:divide-[#DECDF5]/10">
          {technicianBreakdown.map((tech) => (
            <div key={tech.technicianId} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[#241F21] dark:text-[#F5F2EC]">
                      {tech.name}
                    </p>
                    {tech.employeeId && (
                      <span className="rounded bg-[#C6AE82]/18 px-1.5 py-0.5 font-mono text-[10px] text-[#7B653D] dark:bg-[#C6AE82]/15 dark:text-[#E2CEAA]">
                        {tech.employeeId}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                    {tech.specialty || tech.email}
                    {tech.experienceYears ? ` · ${tech.experienceYears}y exp` : ""}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#63595C]/80 dark:text-[#B0A6A9]/80">
                    {[tech.availability, tech.location, tech.phone].filter(Boolean).join(" · ") ||
                      tech.email}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
                  {tech.activeCount} active
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-[4px] bg-[#FAF9F6] py-1.5 dark:bg-[#151314]">
                  <span className="block text-[10px] text-[#63595C] dark:text-[#B0A6A9]">Due</span>
                  <span className="font-mono font-medium tabular-nums">{tech.due}</span>
                </div>
                <div className="rounded-[4px] bg-[#FAF9F6] py-1.5 dark:bg-[#151314]">
                  <span className="block text-[10px] text-[#63595C] dark:text-[#B0A6A9]">Booked</span>
                  <span className="font-mono font-medium tabular-nums">{tech.booked}</span>
                </div>
                <div className="rounded-[4px] bg-[#FAF9F6] py-1.5 dark:bg-[#151314]">
                  <span className="block text-[10px] text-[#63595C] dark:text-[#B0A6A9]">In Svc</span>
                  <span className="font-mono font-medium tabular-nums">{tech.inService}</span>
                </div>
                <div className="rounded-[4px] bg-[#FAF9F6] py-1.5 dark:bg-[#151314]">
                  <span className="block text-[10px] text-[#63595C] dark:text-[#B0A6A9]">Done</span>
                  <span className="font-mono font-medium tabular-nums">{tech.completed}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE]/75 text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/80 dark:text-[#B0A6A9]">
              <tr>
                <th className="px-5 py-3">Technician</th>
                <th className="px-4 py-3">Role &amp; Hub</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Active</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-right">Booked</th>
                <th className="px-4 py-3 text-right">In Service</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
              {technicianBreakdown.map((tech) => (
                <tr
                  key={tech.technicianId}
                  className="transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#241F21] dark:text-[#F5F2EC]">
                        {tech.name}
                      </span>
                      {tech.employeeId && (
                        <span className="rounded bg-[#C6AE82]/18 px-1.5 py-0.5 font-mono text-[10px] text-[#7B653D] dark:bg-[#C6AE82]/15 dark:text-[#E2CEAA]">
                          {tech.employeeId}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {tech.phone ? `${tech.phone} · ` : ""}
                      {tech.email}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="text-[#241F21] dark:text-[#E8E2DA]">
                      {tech.specialty || "Fleet Technician"}
                      {tech.experienceYears ? ` (${tech.experienceYears} yrs)` : ""}
                    </div>
                    <div className="text-[#63595C] dark:text-[#B0A6A9]">
                      {tech.location || "Regional Hub"}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#63595C]/15 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#241F21] dark:border-[#DECDF5]/15 dark:bg-[#231F20] dark:text-[#E8E2DA]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4C8577] dark:bg-[#7BB5A7]" />
                      {tech.availability || "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
                    {tech.activeCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#63595C] dark:text-[#B0A6A9]">
                    {tech.due}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#63595C] dark:text-[#B0A6A9]">
                    {tech.booked}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#63595C] dark:text-[#B0A6A9]">
                    {tech.inService}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#63595C] dark:text-[#B0A6A9]">
                    {tech.completed}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#241F21] dark:text-[#F5F2EC]">
                    {tech.totalAssigned}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
