import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { AlertTriangle, BellOff, CheckCircle2 } from "lucide-react";
import { alertService } from "../services/alertService";
import { extractErrorMessage } from "../services/api";
import { formatDate, formatDateTime, formatMiles } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

export function AlertsPage() {
  const { refreshAlertCount } = useOutletContext() || {};
  const [alerts, setAlerts] = useState([]);
  const [includeDismissed, setIncludeDismissed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  async function handleConfirmDismiss() {
    if (!dismissTarget) return;
    setDismissing(true);
    try {
      await alertService.dismiss(dismissTarget.id);
      setDismissTarget(null);
      await loadAlerts();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to dismiss alert"));
      setDismissTarget(null);
    } finally {
      setDismissing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Overdue Service Alerts
          </h1>
          <p className="text-sm text-slate-500">
            Vehicles that remained Due past their grace period without being booked. Dismissing applies only to the current maintenance cycle.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={includeDismissed}
            onChange={(e) => setIncludeDismissed(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          Show dismissed cycle history
        </label>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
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
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 rounded-lg p-2 ${
                      alert.isDismissed
                        ? "bg-slate-100 text-slate-500"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/vehicles/${alert.vehicle?.id}`}
                        className="text-sm font-bold text-slate-900 hover:text-blue-600"
                      >
                        {alert.vehicle?.registrationNumber}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {alert.vehicle?.make} {alert.vehicle?.model} (
                        {formatMiles(alert.vehicle?.currentOdometer)})
                      </span>
                      <Badge variant="slate">Cycle #{alert.cycleNumber}</Badge>
                      {alert.isDismissed ? (
                        <Badge variant="slate">Dismissed</Badge>
                      ) : (
                        <Badge variant="rose">Overdue</Badge>
                      )}
                    </div>

                    <p className="text-xs text-slate-700">
                      {alert.serviceRecord?.description}
                    </p>

                    <p className="text-[11px] text-slate-500">
                      Due since {formatDate(alert.serviceRecord?.dueSince)} · Alert created{" "}
                      {formatDateTime(alert.createdAt)}
                      {alert.isDismissed &&
                        ` · Dismissed by ${alert.dismissedBy?.name || "Manager"} on ${formatDateTime(alert.dismissedAt)}`}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/services/${alert.serviceRecord?.id}`}>
                    <Button variant="outline" size="sm">
                      Open Service Record
                    </Button>
                  </Link>
                  {!alert.isDismissed && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDismissTarget(alert)}
                    >
                      <BellOff className="h-3.5 w-3.5" />
                      Dismiss Alert
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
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
