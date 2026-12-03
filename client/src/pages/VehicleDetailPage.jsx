import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Archive, ArchiveRestore, ArrowLeft, Edit2, Plus, Wrench } from "lucide-react";
import { vehicleService } from "../services/vehicleService";
import { serviceRecordService } from "../services/serviceRecordService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { formatDate, formatInr, formatMiles } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";
import { TextareaField } from "../components/ui/FormField";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../components/ui/Table";
import { StatusBadge } from "../components/common/StatusBadge";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { VehicleFormModal } from "../components/vehicles/VehicleFormModal";

export function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFleetManager } = useAuth();
  const { refreshAlertCount } = useOutletContext() || {};

  const [vehicle, setVehicle] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [archiveLoading, setArchiveLoading] = useState(false);

  const [createServiceOpen, setCreateServiceOpen] = useState(false);
  const [newDesc, setNewDesc] = useState("");
  const [creatingService, setCreatingService] = useState(false);
  const [createServiceError, setCreateServiceError] = useState("");

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [veh, history] = await Promise.all([
        vehicleService.getById(id),
        vehicleService.getHistory(id, { limit: 50 }),
      ]);
      setVehicle(veh);
      setServices(history.services);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load vehicle details"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleArchiveRestore() {
    if (!vehicle) return;
    setArchiveLoading(true);
    try {
      if (vehicle.isArchived) {
        await vehicleService.restore(vehicle.id);
      } else {
        await vehicleService.archive(vehicle.id);
      }
      setConfirmArchiveOpen(false);
      await loadDetail();
      refreshAlertCount?.();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update archive state"));
    } finally {
      setArchiveLoading(false);
    }
  }

  async function handleCreateService(e) {
    e.preventDefault();
    setCreateServiceError("");
    setCreatingService(true);
    try {
      const created = await serviceRecordService.create({
        vehicleId: vehicle.id,
        description: newDesc.trim(),
      });
      setCreateServiceOpen(false);
      setNewDesc("");
      navigate(`/services/${created.id}`);
    } catch (err) {
      setCreateServiceError(extractErrorMessage(err, "Failed to create service record"));
    } finally {
      setCreatingService(false);
    }
  }

  if (loading) return <LoadingState message="Loading vehicle profile..." />;

  if (error && !vehicle) {
    return (
      <div className="space-y-4">
        <Link
          to="/vehicles"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300"
        >
          <ArrowLeft className="h-4 w-4" /> Back to vehicles
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      </div>
    );
  }

  const summary = vehicle.maintenanceSummary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Link
            to={isFleetManager ? "/vehicles" : "/my-services"}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#63595C] transition-colors hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isFleetManager ? "Back to Fleet" : "Back to Assigned Services"}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
              {vehicle.registrationNumber}
            </h1>
            {vehicle.isArchived && <Badge variant="slate">Archived</Badge>}
            {!vehicle.isArchived && summary.isIntervalReached && (
              <Badge variant="amber" dot>Due</Badge>
            )}
          </div>
          <p className="text-sm text-[#63595C] dark:text-[#B0A6A9]">
            {vehicle.year ? `${vehicle.year} ` : ""}
            {vehicle.make} {vehicle.model}
            {vehicle.vehicleType ? ` · ${vehicle.vehicleType}` : ""}
          </p>
          {(vehicle.ownerName || vehicle.hubLocation) && (
            <p className="text-xs text-[#63595C]/80 dark:text-[#B0A6A9]/80">
              {[vehicle.ownerName, vehicle.hubLocation].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>

        {isFleetManager && (
          <div className="flex flex-wrap items-center gap-2">
            {!vehicle.isArchived && (
              <Button size="sm" onClick={() => setCreateServiceOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New Service Record
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Edit2 className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmArchiveOpen(true)}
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
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Current Odometer
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {formatMiles(vehicle.currentOdometer)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Service Intervals
            </p>
            <p className="mt-2 font-mono text-base font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {vehicle.dateIntervalDays}d / {formatMiles(vehicle.mileageInterval)}
            </p>
            <p className="mt-1 text-xs text-[#63595C] dark:text-[#B0A6A9]">
              Grace period: {vehicle.gracePeriodDays} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Last Completed Service
            </p>
            <p className="mt-2 font-mono text-base font-semibold text-[#241F21] dark:text-[#F5F2EC]">
              {formatDate(vehicle.lastServiceDate)}
            </p>
            <p className="mt-1 font-mono text-xs text-[#63595C] tabular-nums dark:text-[#B0A6A9]">
              At {formatMiles(vehicle.lastServiceOdometer)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Next Due Target
            </p>
            <p className="mt-2 font-mono text-base font-semibold text-[#241F21] dark:text-[#F5F2EC]">
              {formatDate(summary.nextDueDate)}
            </p>
            <p className="mt-1 font-mono text-xs text-[#63595C] tabular-nums dark:text-[#B0A6A9]">
              Or {formatMiles(summary.nextDueOdometer)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Driver, Compliance, GPS Telemetry & Warranty overview */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                Assigned Driver
              </p>
              <Link
                to="/fleet-hub?tab=drivers"
                className="text-[11px] font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
              >
                Manage
              </Link>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#241F21] dark:text-[#F5F2EC]">
              {vehicle.assignedDriverName || "Unassigned"}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
              {vehicle.assignedDriverPhone || "No phone registered"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                Statutory Renewals
              </p>
              <Link
                to="/fleet-hub?tab=renewals"
                className="text-[11px] font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
              >
                Details
              </Link>
            </div>
            <p className="mt-1.5 text-xs text-[#241F21] dark:text-[#E8E2DA]">
              Insurance: <span className="font-mono font-semibold">{formatDate(vehicle.insuranceExpiryDate)}</span>
            </p>
            <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">
              RC: <span className="font-mono">{formatDate(vehicle.registrationExpiryDate)}</span> · PUC:{" "}
              <span className="font-mono">{formatDate(vehicle.pucExpiryDate)}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Live GPS Location
              </p>
              <Link
                to="/fleet-hub?tab=tracking"
                className="text-[11px] font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
              >
                Track Map
              </Link>
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold text-[#241F21] dark:text-[#F5F2EC]">
              {vehicle.lastLocationName || vehicle.hubLocation || "Pending GPS Ping"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
              {vehicle.trackingStatus || "Idle"}
              {vehicle.currentLat != null ? ` · ${vehicle.currentLat.toFixed(2)}, ${vehicle.currentLng.toFixed(2)}` : ""}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                Warranty &amp; Recalls
              </p>
              <Link
                to="/fleet-hub?tab=warranty"
                className="text-[11px] font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
              >
                Open
              </Link>
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {vehicle.warrantyProvider || "Standard Manufacturer"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Until {formatDate(vehicle.warrantyExpiryDate)} · {vehicle.warrantyRecalls?.length || 0} record(s)
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Service History</CardTitle>
          <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
            {services.length} record(s)
          </span>
        </CardHeader>
        {services.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={Wrench}
              title="No service records yet"
              description="Service history for this vehicle will appear here."
            />
          </CardContent>
        ) : (
          <>
            <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
              {services.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => navigate(`/services/${record.id}`)}
                  className="block w-full space-y-2 p-4 text-left hover:bg-stone-50 dark:hover:bg-zinc-800/40 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {record.description}
                    </p>
                    <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Scheduled: {formatDate(record.scheduledDate)}</span>
                    <span>
                      Completed: {formatDate(record.serviceDate || record.completedAt)}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>Description</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Completed</TableHeaderCell>
                  <TableHeaderCell>Technicians</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {services.map((record) => (
                  <TableRow
                    key={record.id}
                    onClick={() => navigate(`/services/${record.id}`)}
                  >
                    <TableCell className="max-w-md font-medium text-zinc-900 dark:text-zinc-100">
                      {record.description}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatDate(record.scheduledDate)}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      <div>{formatDate(record.serviceDate || record.completedAt)}</div>
                      {record.completedOdometer !== null && (
                        <div className="text-zinc-500 dark:text-zinc-400">
                          {formatMiles(record.completedOdometer)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {record.assignedTechnicians?.length > 0
                        ? record.assignedTechnicians.map((t) => t.name).join(", ")
                        : "Unassigned"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Card>

      {/* Trips, Fuel & Inspection Checklists for this vehicle */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Driver Trips</CardTitle>
            <Link
              to="/trips-fuel"
              className="text-xs font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
            >
              All Trips
            </Link>
          </CardHeader>
          <CardContent>
            {vehicle.tripLogs?.length > 0 ? (
              <ul className="divide-y divide-[#63595C]/12 dark:divide-[#DECDF5]/10">
                {vehicle.tripLogs.slice(0, 4).map((t) => (
                  <li key={t.id} className="py-2 first:pt-0 last:pb-0 text-xs">
                    <div className="flex items-center justify-between font-medium text-[#241F21] dark:text-[#F5F2EC]">
                      <span>{t.driverName}</span>
                      <span className="font-mono">+{formatMiles(t.distanceKm)}</span>
                    </div>
                    <p className="mt-0.5 text-[#63595C] dark:text-[#B0A6A9]">
                      {t.origin} → {t.destination}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">No trips recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Fuel Fills</CardTitle>
            <Link
              to="/trips-fuel"
              className="text-xs font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
            >
              Fuel Logs
            </Link>
          </CardHeader>
          <CardContent>
            {vehicle.fuelLogs?.length > 0 ? (
              <ul className="divide-y divide-[#63595C]/12 dark:divide-[#DECDF5]/10">
                {vehicle.fuelLogs.slice(0, 4).map((f) => (
                  <li key={f.id} className="py-2 first:pt-0 last:pb-0 text-xs">
                    <div className="flex items-center justify-between font-medium text-[#241F21] dark:text-[#F5F2EC]">
                      <span>
                        {f.litres} L ({f.fuelType})
                      </span>
                      <span className="font-mono">{formatInr(f.costInr)}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                      {formatDate(f.fillDate)} · {formatMiles(f.odometer)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">No fuel logs recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Inspection Checklists</CardTitle>
            <Link
              to="/inspections"
              className="text-xs font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
            >
              All Checks
            </Link>
          </CardHeader>
          <CardContent>
            {vehicle.inspections?.length > 0 ? (
              <ul className="divide-y divide-stone-200/70 dark:divide-zinc-800">
                {vehicle.inspections.slice(0, 4).map((ins) => (
                  <li key={ins.id} className="py-2 first:pt-0 last:pb-0 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {ins.inspectionType}
                      </span>
                      <Badge
                        variant={
                          ins.overallStatus === "FAIL"
                            ? "rose"
                            : ins.overallStatus === "NEEDS_ATTENTION"
                            ? "amber"
                            : "emerald"
                        }
                        dot
                      >
                        {ins.overallStatus}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatDate(ins.inspectedAt)} · {formatMiles(ins.odometer)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No inspections recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <VehicleFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        vehicle={vehicle}
        onSaved={() => {
          loadDetail();
          refreshAlertCount?.();
        }}
      />

      <ConfirmDialog
        isOpen={confirmArchiveOpen}
        onClose={() => setConfirmArchiveOpen(false)}
        onConfirm={handleArchiveRestore}
        loading={archiveLoading}
        title={
          vehicle.isArchived
            ? `Restore ${vehicle.registrationNumber}?`
            : `Archive ${vehicle.registrationNumber}?`
        }
        message={
          vehicle.isArchived
            ? "Restoring makes this vehicle visible in the active fleet list again."
            : "Archiving hides this vehicle from the default fleet list while keeping all service history."
        }
        confirmLabel={vehicle.isArchived ? "Restore Vehicle" : "Archive Vehicle"}
        confirmVariant={vehicle.isArchived ? "primary" : "danger"}
      />

      <Modal
        isOpen={createServiceOpen}
        onClose={() => setCreateServiceOpen(false)}
        title={`New Service Record — ${vehicle.registrationNumber}`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCreateServiceOpen(false)}
              disabled={creatingService}
            >
              Cancel
            </Button>
            <Button type="submit" form="quick-service-form" loading={creatingService}>
              Create Service Record
            </Button>
          </>
        }
      >
        <form id="quick-service-form" onSubmit={handleCreateService} className="space-y-4">
          {createServiceError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {createServiceError}
            </div>
          )}
          <TextareaField
            id="service-desc"
            label="Work Description"
            placeholder="Describe required maintenance or inspection work..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
