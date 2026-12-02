import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Edit2,
  Gauge,
  Plus,
  Wrench,
} from "lucide-react";
import { vehicleService } from "../services/vehicleService";
import { serviceRecordService } from "../services/serviceRecordService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { formatDate, formatMiles } from "../utils/formatters";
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to vehicles
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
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
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isFleetManager ? "Back to Fleet" : "Back to Assigned Services"}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {vehicle.registrationNumber}
            </h1>
            {vehicle.isArchived && <Badge variant="slate">Archived</Badge>}
            {!vehicle.isArchived && summary.isIntervalReached && (
              <Badge variant="amber">Maintenance Due</Badge>
            )}
          </div>
          <p className="text-sm text-slate-500">
            {vehicle.year ? `${vehicle.year} ` : ""}
            {vehicle.make} {vehicle.model}
          </p>
        </div>

        {isFleetManager && (
          <div className="flex flex-wrap items-center gap-2">
            {!vehicle.isArchived && (
              <Button onClick={() => setCreateServiceOpen(true)}>
                <Plus className="h-4 w-4" />
                New Service Record
              </Button>
            )}
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Edit2 className="h-4 w-4" />
              Edit
            </Button>
            <Button
              variant={vehicle.isArchived ? "secondary" : "outline"}
              onClick={() => setConfirmArchiveOpen(true)}
            >
              {vehicle.isArchived ? (
                <>
                  <ArchiveRestore className="h-4 w-4" /> Restore
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" /> Archive
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-start gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Current Odometer</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
                {formatMiles(vehicle.currentOdometer)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start gap-3">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Service Intervals</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                {vehicle.dateIntervalDays} days / {formatMiles(vehicle.mileageInterval)}
              </p>
              <p className="text-xs text-slate-500">
                Grace period: {vehicle.gracePeriodDays} days
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start gap-3">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Last Completed Service</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {formatDate(vehicle.lastServiceDate)}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                At {formatMiles(vehicle.lastServiceOdometer)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <p className="text-xs font-medium text-slate-500">Next Due Target</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {formatDate(summary.nextDueDate)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Or {formatMiles(summary.nextDueOdometer)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Service History ({services.length})</CardTitle>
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
          <Table>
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
                  <TableCell className="max-w-md font-medium text-slate-900">
                    {record.description}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {formatDate(record.scheduledDate)}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    <div>{formatDate(record.serviceDate || record.completedAt)}</div>
                    {record.completedOdometer !== null && (
                      <div className="text-slate-500">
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
        )}
      </Card>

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
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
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
