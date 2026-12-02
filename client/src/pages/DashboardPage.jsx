import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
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
  { key: "DUE", label: "Due", barColor: "bg-amber-600 dark:bg-amber-400" },
  { key: "BOOKED", label: "Booked", barColor: "bg-sky-600 dark:bg-sky-400" },
  { key: "IN_SERVICE", label: "In Service", barColor: "bg-teal-600 dark:bg-teal-400" },
  { key: "COMPLETED", label: "Completed", barColor: "bg-emerald-600 dark:bg-emerald-400" },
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

  const activeBarColor = isDark ? "#fafafa" : "#13342e";
  const zeroBarColor = isDark ? "#27272a" : "#e7e5e4";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {isFleetManager ? "Fleet Maintenance Overview" : "My Maintenance Overview"}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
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
          <Link key={kpi.label} to={kpi.to} className="block">
            <Card className="h-full hover:border-stone-300 dark:hover:border-zinc-700">
              <CardContent className="p-4 sm:p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </p>
                <p
                  className={`mt-2 text-3xl font-bold tabular-nums ${
                    kpi.danger
                      ? "text-rose-700 dark:text-rose-400"
                      : "text-zinc-900 dark:text-zinc-50"
                  }`}
                >
                  {kpi.value}
                </p>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {kpi.hint}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {isFleetManager && (pendingTechs.length > 0 || verificationFeedback) && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Pending Technician Verifications</CardTitle>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                New technician registrations remain locked until you verify their profile.
              </p>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              {pendingTechs.length} pending
            </span>
          </CardHeader>
          <CardContent className="space-y-3">
            {verificationFeedback && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                {verificationFeedback}
              </div>
            )}

            {pendingTechs.length > 0 && (
              <div className="divide-y divide-stone-200/80 rounded-lg border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                {pendingTechs.map((tech) => (
                  <div
                    key={tech.id}
                    className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {tech.name}
                        </span>
                        {tech.employeeId && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            {tech.employeeId}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {tech.email}
                        {tech.phone ? ` · ${tech.phone}` : ""}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300">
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
            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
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
                      backgroundColor: isDark ? "#18181b" : "#ffffff",
                      borderColor: isDark ? "#27272a" : "#e7e5e4",
                      color: isDark ? "#fafafa" : "#18181b",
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
            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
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
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200/70 dark:bg-zinc-800">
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
            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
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
                    stroke={isDark ? "#27272a" : "#e7e5e4"}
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
                      backgroundColor: isDark ? "#18181b" : "#ffffff",
                      borderColor: isDark ? "#27272a" : "#e7e5e4",
                      color: isDark ? "#fafafa" : "#18181b",
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Due" stackId="a" fill="#d97706" />
                  <Bar dataKey="Booked" stackId="a" fill="#0284c7" />
                  <Bar dataKey="In Service" stackId="a" fill="#0d9488" />
                  <Bar
                    dataKey="Completed"
                    stackId="a"
                    fill={isDark ? "#e4e4e7" : "#13342e"}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-center">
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
          <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
            {technicianBreakdown.length} technician(s)
          </span>
        </CardHeader>

        {/* Mobile/tablet card list */}
        <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
          {technicianBreakdown.map((tech) => (
            <div key={tech.technicianId} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {tech.name}
                    </p>
                    {tech.employeeId && (
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {tech.employeeId}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {tech.specialty || tech.email}
                    {tech.experienceYears ? ` · ${tech.experienceYears}y exp` : ""}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                    {[tech.availability, tech.location, tech.phone].filter(Boolean).join(" · ") ||
                      tech.email}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {tech.activeCount} active
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded bg-stone-50 py-1.5 dark:bg-zinc-950">
                  <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Due</span>
                  <span className="font-mono font-medium tabular-nums">{tech.due}</span>
                </div>
                <div className="rounded bg-stone-50 py-1.5 dark:bg-zinc-950">
                  <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Booked</span>
                  <span className="font-mono font-medium tabular-nums">{tech.booked}</span>
                </div>
                <div className="rounded bg-stone-50 py-1.5 dark:bg-zinc-950">
                  <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">In Svc</span>
                  <span className="font-mono font-medium tabular-nums">{tech.inService}</span>
                </div>
                <div className="rounded bg-stone-50 py-1.5 dark:bg-zinc-950">
                  <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">Done</span>
                  <span className="font-mono font-medium tabular-nums">{tech.completed}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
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
            <tbody className="divide-y divide-stone-200/70 dark:divide-zinc-800">
              {technicianBreakdown.map((tech) => (
                <tr
                  key={tech.technicianId}
                  className="hover:bg-stone-50/70 dark:hover:bg-zinc-800/40"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {tech.name}
                      </span>
                      {tech.employeeId && (
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {tech.employeeId}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {tech.phone ? `${tech.phone} · ` : ""}
                      {tech.email}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="text-zinc-800 dark:text-zinc-200">
                      {tech.specialty || "Fleet Technician"}
                      {tech.experienceYears ? ` (${tech.experienceYears} yrs)` : ""}
                    </div>
                    <div className="text-zinc-500 dark:text-zinc-400">
                      {tech.location || "Regional Hub"}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                      {tech.availability || "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {tech.activeCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {tech.due}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {tech.booked}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {tech.inService}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                    {tech.completed}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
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
