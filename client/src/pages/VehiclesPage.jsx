import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Archive, ArchiveRestore, Edit2, Eye, Plus, Search, Truck, Upload } from "lucide-react";
import { vehicleService } from "../services/vehicleService";
import { extractErrorMessage } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate, formatMiles } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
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
import { VehicleFormModal } from "../components/vehicles/VehicleFormModal";
import { OdometerImportModal } from "../components/vehicles/OdometerImportModal";

export function VehiclesPage() {
  const navigate = useNavigate();
  const { refreshAlertCount } = useOutletContext() || {};

  const [vehicles, setVehicles] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [archivedFilter, setArchivedFilter] = useState("false");
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await vehicleService.list({
        archived: archivedFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 15,
      });
      setVehicles(res.vehicles);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load vehicles"));
    } finally {
      setLoading(false);
    }
  }, [archivedFilter, debouncedSearch, page]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  useEffect(() => {
    setPage(1);
  }, [archivedFilter, debouncedSearch]);

  async function handleArchiveToggle() {
    if (!confirmTarget) return;
    setActionLoading(true);
    try {
      if (confirmTarget.isArchived) {
        await vehicleService.restore(confirmTarget.id);
      } else {
        await vehicleService.archive(confirmTarget.id);
      }
      setConfirmTarget(null);
      await loadVehicles();
      refreshAlertCount?.();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update vehicle archive state"));
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Vehicle Fleet
          </h1>
          <p className="text-sm text-slate-500">
            Manage registration details, odometer readings, and maintenance intervals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setImportModalOpen(true)}>
            <Upload className="h-4 w-4" />
            Import Odometer CSV
          </Button>
          <Button
            onClick={() => {
              setEditingVehicle(null);
              setFormModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { value: "false", label: "Active" },
              { value: "true", label: "Archived" },
              { value: "all", label: "All" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setArchivedFilter(tab.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  archivedFilter === tab.value
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search registration, make, or model..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading vehicles..." />
        ) : vehicles.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Truck}
              title="No vehicles match your view"
              description="Adjust your archive filter or search query, or add a new vehicle."
            />
          </div>
        ) : (
          <>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Odometer</TableHeaderCell>
                  <TableHeaderCell>Service Intervals</TableHeaderCell>
                  <TableHeaderCell>Next Due</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {vehicles.map((vehicle) => {
                  const summary = vehicle.maintenanceSummary || {};
                  const hasActiveAlert = (vehicle.overdueAlerts?.length || 0) > 0;
                  return (
                    <TableRow
                      key={vehicle.id}
                      onClick={() => navigate(`/vehicles/${vehicle.id}`)}
                    >
                      <TableCell>
                        <div className="font-semibold text-slate-900">
                          {vehicle.registrationNumber}
                        </div>
                        <div className="text-xs text-slate-500">
                          {vehicle.year ? `${vehicle.year} ` : ""}
                          {vehicle.make} {vehicle.model}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums font-medium text-slate-900">
                        {formatMiles(vehicle.currentOdometer)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 tabular-nums">
                        <div>Every {vehicle.dateIntervalDays} days</div>
                        <div>Every {formatMiles(vehicle.mileageInterval)}</div>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        <div>{formatDate(summary.nextDueDate)}</div>
                        <div className="text-slate-500">
                          {formatMiles(summary.nextDueOdometer)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {vehicle.isArchived ? (
                            <Badge variant="slate">Archived</Badge>
                          ) : hasActiveAlert ? (
                            <Badge variant="rose">Overdue Alert</Badge>
                          ) : summary.isIntervalReached ? (
                            <Badge variant="amber">Interval Reached</Badge>
                          ) : (
                            <Badge variant="emerald">On Schedule</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div
                          className="inline-flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/vehicles/${vehicle.id}`)}
                            title="View vehicle"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingVehicle(vehicle);
                              setFormModalOpen(true);
                            }}
                            title="Edit vehicle"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmTarget(vehicle)}
                            title={vehicle.isArchived ? "Restore vehicle" : "Archive vehicle"}
                          >
                            {vehicle.isArchived ? (
                              <ArchiveRestore className="h-3.5 w-3.5 text-blue-600" />
                            ) : (
                              <Archive className="h-3.5 w-3.5 text-slate-500" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span>
                Showing {vehicles.length} of {meta.total} vehicle(s)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="tabular-nums">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <VehicleFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        vehicle={editingVehicle}
        onSaved={() => {
          loadVehicles();
          refreshAlertCount?.();
        }}
      />

      <OdometerImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={() => {
          loadVehicles();
          refreshAlertCount?.();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleArchiveToggle}
        loading={actionLoading}
        title={
          confirmTarget?.isArchived
            ? `Restore ${confirmTarget?.registrationNumber}?`
            : `Archive ${confirmTarget?.registrationNumber}?`
        }
        message={
          confirmTarget?.isArchived
            ? "This vehicle will return to the active fleet view with all service history intact."
            : "Archiving removes this vehicle from the default fleet view without destroying any service history."
        }
        confirmLabel={confirmTarget?.isArchived ? "Restore Vehicle" : "Archive Vehicle"}
        confirmVariant={confirmTarget?.isArchived ? "primary" : "danger"}
      />
    </div>
  );
}
