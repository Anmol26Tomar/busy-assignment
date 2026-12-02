import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dashboardService } from "../services/alertService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/Card";
import { LoadingState } from "../components/ui/Spinner";
import { StatusBadge } from "../components/common/StatusBadge";

const STATUS_BAR_COLORS = {
  DUE: "bg-amber-500",
  BOOKED: "bg-blue-600",
  IN_SERVICE: "bg-indigo-600",
  COMPLETED: "bg-emerald-600",
};

export function DashboardPage() {
  const { isFleetManager } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    dashboardService
      .getSummary()
      .then(setData)
      .catch((err) => setError(extractErrorMessage(err, "Failed to load dashboard")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading dashboard metrics..." />;

  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const { headline, statusBreakdown, technicianBreakdown, weeklyCompletions } = data;
  const totalStatusCount = Object.values(statusBreakdown).reduce((a, b) => a + b, 0);

  const kpis = [
    {
      label: "Vehicles Due",
      value: headline.vehiclesDue,
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
      to: "/services?status=DUE",
    },
    {
      label: "Currently In Service",
      value: headline.vehiclesInService,
      icon: Wrench,
      accent: "bg-indigo-50 text-indigo-700",
      to: "/services?status=IN_SERVICE",
    },
    {
      label: "Completed This Week",
      value: headline.servicesCompletedThisWeek,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-700",
      to: "/services?status=COMPLETED",
    },
    {
      label: "Vehicles Overdue",
      value: headline.vehiclesOverdue,
      icon: AlertTriangle,
      accent:
        headline.vehiclesOverdue > 0
          ? "bg-rose-50 text-rose-700"
          : "bg-slate-100 text-slate-600",
      to: isFleetManager ? "/alerts" : "/my-services",
    },
  ];

  const chartData = weeklyCompletions.map((w) => ({
    week: w.weekLabel.slice(5), // MM-DD
    completed: w.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {isFleetManager ? "Fleet Maintenance Dashboard" : "My Maintenance Overview"}
        </h1>
        <p className="text-sm text-slate-500">
          Real-time maintenance status, technician workload, and 8-week completion trend.
        </p>
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="block group">
              <Card className="transition-shadow group-hover:shadow-sm">
                <CardContent className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                  <div className={`rounded-xl p-2.5 ${kpi.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 8-week completion chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Services Completed Per Week (Last 8 Weeks)</CardTitle>
            <CardDescription>
              Weekly totals aggregated on the backend (UTC week starting Monday)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={{ stroke: "#cbd5e1" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "0.5rem",
                      borderColor: "#e2e8f0",
                      fontSize: "0.75rem",
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed Services"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Service Status Breakdown</CardTitle>
            <CardDescription>{totalStatusCount} total service record(s)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {["DUE", "BOOKED", "IN_SERVICE", "COMPLETED"].map((statusKey) => {
              const count = statusBreakdown[statusKey] || 0;
              const pct = totalStatusCount > 0 ? Math.round((count / totalStatusCount) * 100) : 0;
              return (
                <div key={statusKey} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <StatusBadge status={statusKey} />
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${STATUS_BAR_COLORS[statusKey]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Technician breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Technician Workload Breakdown</CardTitle>
          <CardDescription>
            Assigned service records grouped by technician and lifecycle stage
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Technician</th>
                <th className="px-4 py-3 text-right">Active</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-right">Booked</th>
                <th className="px-4 py-3 text-right">In Service</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-5 py-3 text-right">Total Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {technicianBreakdown.map((tech) => (
                <tr key={tech.technicianId} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{tech.name}</div>
                    <div className="text-xs text-slate-500">{tech.email}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-blue-700 tabular-nums">
                    {tech.activeCount}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {tech.due}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {tech.booked}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {tech.inService}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {tech.completed}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900">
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
