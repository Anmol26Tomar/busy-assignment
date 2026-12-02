import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Archive, ArchiveRestore, Plus, Search, Truck, Upload } from "lucide-react";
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

function getVehicleStatusBadge(vehicle) {
  const summary = vehicle.maintenanceSummary || {};
  const hasActiveAlert = (vehicle.overdueAlerts?.length || 0) > 0;
  if (vehicle.isArchived) return <Badge variant="slate">Archived</Badge>;
  if (hasActiveAlert) return <Badge variant="rose" dot>Overdue</Badge>;
  if (summary.isIntervalReached) return <Badge variant="amber" dot>Due</Badge>;
  return <Badge variant="slate">Compliant</Badge>;
}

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
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Fleet Vehicles
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Manage vehicle registrations, odometer baselines, and dual date/mileage intervals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setArchivedFilter((prev) => (prev === "true" ? "false" : "true"))
            }
          >
            {archivedFilter === "true" ? "View Active" : "View Archived"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportModalOpen(true)}>
            <Upload className="h-3.5 w-3.5" />
            Import Odometer CSV
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingVehicle(null);
              setFormModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Vehicle
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-stone-200/80 px-4 py-3 sm:flex-row sm:items-center sm:px-5 dark:border-zinc-800">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search registration, make, or model..."
              aria-label="Search vehicles"
              className="min-h-[38px] w-full rounded-lg border border-stone-300 bg-white py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-zinc-100/15"
            />
          </div>

          <div className="inline-flex self-start rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
            {[
              { value: "false", label: "Active" },
              { value: "true", label: "Archived" },
              { value: "all", label: "All" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setArchivedFilter(tab.value)}
                className={`min-h-[30px] rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  archivedFilter === tab.value
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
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
            {/* Mobile card list */}
            <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
              {vehicles.map((vehicle) => {
                const summary = vehicle.maintenanceSummary || {};
                return (
                  <div
                    key={vehicle.id}
                    className="space-y-3 p-4 hover:bg-stone-50/70 dark:hover:bg-zinc-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/vehicles/${vehicle.id}`)}
                        className="text-left cursor-pointer"
                      >
                        <div className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {vehicle.registrationNumber}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {vehicle.year ? `${vehicle.year} ` : ""}
                          {vehicle.make} {vehicle.model}
                          {vehicle.vehicleType ? ` · ${vehicle.vehicleType}` : ""}
                        </div>
                        {(vehicle.ownerName || vehicle.hubLocation) && (
                          <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
                            {[vehicle.ownerName, vehicle.hubLocation].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </button>
                      {getVehicleStatusBadge(vehicle)}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-zinc-950">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Odometer
                        </span>
                        <span className="font-mono font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                          {formatMiles(vehicle.currentOdometer)}
                        </span>
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-zinc-950">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Next Due
                        </span>
                        <span className="font-mono font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                          {formatDate(summary.nextDueDate)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingVehicle(vehicle);
                          setFormModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmTarget(vehicle)}
                      >
                        {vehicle.isArchived ? "Restore" : "Archive"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table matching Reference Image 5 */}
            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>Registration</TableHeaderCell>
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
                  return (
                    <TableRow
                      key={vehicle.id}
                      onClick={() => navigate(`/vehicles/${vehicle.id}`)}
                    >
                      <TableCell className="whitespace-nowrap font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {vehicle.registrationNumber}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">
                          {vehicle.make} {vehicle.model}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="font-mono">{vehicle.year || "—"}</span>
                          {vehicle.vehicleType ? ` · ${vehicle.vehicleType}` : ""}
                        </div>
                        {(vehicle.ownerName || vehicle.hubLocation || vehicle.assignedDriverName) && (
                          <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                            {[
                              vehicle.assignedDriverName ? `Driver: ${vehicle.assignedDriverName}` : null,
                              vehicle.hubLocation,
                              vehicle.ownerName,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatMiles(vehicle.currentOdometer)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                        {vehicle.dateIntervalDays}d / {formatMiles(vehicle.mileageInterval)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums">
                        <div className="text-zinc-900 dark:text-zinc-200">
                          {formatDate(summary.nextDueDate)}
                        </div>
                        <div className="text-zinc-500 dark:text-zinc-400">
                          or {formatMiles(summary.nextDueOdometer)}
                        </div>
                      </TableCell>
                      <TableCell>{getVehicleStatusBadge(vehicle)}</TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div
                          className="inline-flex items-center justify-end gap-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVehicle(vehicle);
                              setFormModalOpen(true);
                            }}
                            aria-label={`Edit ${vehicle.registrationNumber}`}
                            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget(vehicle)}
                            aria-label={
                              vehicle.isArchived
                                ? `Restore ${vehicle.registrationNumber}`
                                : `Archive ${vehicle.registrationNumber}`
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                          >
                            {vehicle.isArchived ? (
                              <>
                                <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                              </>
                            ) : (
                              <>
                                <Archive className="h-3.5 w-3.5" /> Archive
                              </>
                            )}
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 px-4 py-3 text-xs text-zinc-500 sm:px-5 dark:border-zinc-800 dark:text-zinc-400">
              <span className="font-mono tabular-nums">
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
                <span className="font-mono tabular-nums">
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
