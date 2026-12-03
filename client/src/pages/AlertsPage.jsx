import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { alertService } from "../services/alertService";
import { api, extractErrorMessage } from "../services/api";
import { formatDate } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../components/ui/Table";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

function getOverdueDaysText(alert) {
  const dueSince = alert.serviceRecord?.dueSince
    ? new Date(alert.serviceRecord.dueSince)
    : null;
  const grace = alert.vehicle?.gracePeriodDays ?? 7;
  if (!dueSince) return "Overdue";
  const elapsedDays = Math.floor((Date.now() - dueSince.getTime()) / 86400000);
  const pastGrace = Math.max(0, elapsedDays - grace);
  return `+${pastGrace}d past ${grace}d grace`;
}

export function AlertsPage() {
  const { refreshAlertCount } = useOutletContext() || {};
  const [alerts, setAlerts] = useState([]);
  const [includeDismissed, setIncludeDismissed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const [dismissTarget, setDismissTarget] = useState(null);
  const [dismissing, setDismissing] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await alertService.list({
        includeDismissed: includeDismissed ? "true" : "false",
      });
      setAlerts(list);
      refreshAlertCount?.();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load overdue alerts"));
    } finally {
      setLoading(false);
    }
  }, [includeDismissed, refreshAlertCount]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  async function handleEvaluateFleet() {
    setEvaluating(true);
    setError("");
    setStatusMessage("");
    try {
      const res = await api.post("/maintenance/evaluate");
      const { evaluatedVehicles, createdRecordsCount, createdAlertsCount } = res.data.data;
      setStatusMessage(
        `Evaluated ${evaluatedVehicles} active vehicle(s): ${createdRecordsCount} new due record(s), ${createdAlertsCount} new alert(s).`
      );
      await loadAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to evaluate fleet"));
    } finally {
      setEvaluating(false);
    }
  }

  async function handleConfirmDismiss() {
    if (!dismissTarget) return;
    setDismissing(true);
    setError("");
    try {
      await alertService.dismiss(dismissTarget.id);
      setStatusMessage(
        `Dismissed alert for ${dismissTarget.vehicle?.registrationNumber} (Cycle #${dismissTarget.cycleNumber}).`
      );
      setDismissTarget(null);
      await loadAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to dismiss alert"));
      setDismissTarget(null);
    } finally {
      setDismissing(false);
    }
  }

  const activeAlertsCount = alerts.filter((a) => !a.isDismissed).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            Overdue Service Alerts
          </h1>
          <p className="mt-0.5 text-xs text-[#63595C] sm:text-sm dark:text-[#B0A6A9]">
            Vehicles remaining Due past their booking grace period. Dismissing clears the alert for the current service cycle only; it reappears if the next cycle goes overdue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-[#63595C] dark:text-[#B0A6A9] cursor-pointer">
            <input
              type="checkbox"
              checked={includeDismissed}
              onChange={(e) => setIncludeDismissed(e.target.checked)}
              className="h-4 w-4 rounded border-[#63595C]/30 accent-[#4C8577] dark:border-[#DECDF5]/25"
            />
            Show dismissed cycles
          </label>
          <Button variant="outline" size="sm" onClick={handleEvaluateFleet} loading={evaluating}>
            <RefreshCw className="h-3.5 w-3.5" />
            Run Due Check
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-[4px] border border-[#4C8577]/25 bg-[#4C8577]/10 px-4 py-2.5 text-xs font-medium text-[#2D554B] dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15 dark:text-[#BCE0D6]">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState message="Evaluating overdue alerts..." />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No active overdue alerts"
          description="All active vehicles are either on schedule or already booked for service."
        />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{includeDismissed ? "Overdue Alerts" : "Active Overdue Alerts"}</CardTitle>
            <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
              {activeAlertsCount} active
            </span>
          </CardHeader>

          {/* Mobile cards */}
          <div className="divide-y divide-[#63595C]/12 md:hidden dark:divide-[#DECDF5]/10">
            {alerts.map((alert) => (
              <div key={alert.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/vehicles/${alert.vehicle?.id}`}
                      className="font-mono text-sm font-semibold text-[#4C8577] underline decoration-[#C6AE82]/50 underline-offset-2 dark:text-[#7BB5A7]"
                    >
                      {alert.vehicle?.registrationNumber}
                    </Link>
                    <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {alert.vehicle?.make} {alert.vehicle?.model}
                    </p>
                  </div>
                  {alert.isDismissed ? (
                    <Badge variant="slate">Dismissed</Badge>
                  ) : (
                    <Badge variant="rose" className="font-mono">
                      {getOverdueDaysText(alert)}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[#63595C] dark:text-[#D1C8CA]">
                  {alert.serviceRecord?.description}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                    Due {formatDate(alert.serviceRecord?.dueSince)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link to={`/services/${alert.serviceRecord?.id}`}>
                      <Button variant="outline" size="sm">
                        Open Record
                      </Button>
                    </Link>
                    {!alert.isDismissed && (
                      <button
                        type="button"
                        onClick={() => setDismissTarget(alert)}
                        className="px-2 py-1 text-xs font-medium text-[#63595C] transition-colors hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table matching Reference Image 2 */}
          <Table className="hidden md:block">
            <TableHead>
              <tr>
                <TableHeaderCell>Vehicle</TableHeaderCell>
                <TableHeaderCell>Description</TableHeaderCell>
                <TableHeaderCell>Due Date</TableHeaderCell>
                <TableHeaderCell>Overdue By</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {alerts.map((alert) => (
                <TableRow key={alert.id}>
                  <TableCell className="whitespace-nowrap">
                    <Link
                      to={`/vehicles/${alert.vehicle?.id}`}
                      className="font-mono text-sm font-semibold text-[#4C8577] underline decoration-[#C6AE82]/50 underline-offset-2 hover:decoration-[#4C8577] dark:text-[#7BB5A7] dark:decoration-[#C6AE82]/40"
                    >
                      {alert.vehicle?.registrationNumber}
                    </Link>
                    <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {alert.vehicle?.make} {alert.vehicle?.model}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md text-xs leading-relaxed text-[#241F21] dark:text-[#E8E2DA]">
                    {alert.serviceRecord?.description}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                    {formatDate(alert.serviceRecord?.dueSince)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {alert.isDismissed ? (
                      <Badge variant="slate">Dismissed (Cycle #{alert.cycleNumber})</Badge>
                    ) : (
                      <Badge variant="rose" className="font-mono text-[11px]">
                        {getOverdueDaysText(alert)}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link to={`/services/${alert.serviceRecord?.id}`}>
                        <Button variant="outline" size="sm">
                          Open Record
                        </Button>
                      </Link>
                      {!alert.isDismissed && (
                        <button
                          type="button"
                          onClick={() => setDismissTarget(alert)}
                          aria-label={`Dismiss Alert for ${alert.vehicle?.registrationNumber}`}
                          className="text-xs font-medium text-[#63595C] transition-colors hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <ConfirmDialog
        isOpen={Boolean(dismissTarget)}
        onClose={() => setDismissTarget(null)}
        onConfirm={handleConfirmDismiss}
        loading={dismissing}
        title={`Dismiss alert for ${dismissTarget?.vehicle?.registrationNumber}?`}
        message="This dismisses the alert only for the current maintenance cycle. If the vehicle becomes due again in a future cycle and passes its grace period unbooked, a new alert will appear."
        confirmLabel="Dismiss for This Cycle"
        confirmVariant="danger"
      />
    </div>
  );
}
