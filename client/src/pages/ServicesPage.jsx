import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Download, Plus, Search, Wrench } from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { vehicleService } from "../services/vehicleService";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate, formatDateTime } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { SelectField } from "../components/ui/FormField";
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
import { StatusBadge } from "../components/common/StatusBadge";
import { CreateServiceModal } from "../components/services/CreateServiceModal";

export function ServicesPage() {
  const navigate = useNavigate();
  const { isFleetManager } = useAuth();
  const { refreshAlertCount } = useOutletContext() || {};

  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [vehicles, setVehicles] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [vehicleId, setVehicleId] = useState("");
  const [status, setStatus] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    vehicleService
      .list({ archived: "all", limit: 100 })
      .then((res) => setVehicles(res.vehicles))
      .catch(() => {});

    if (isFleetManager) {
      authService
        .listUsers({ role: "TECHNICIAN" })
        .then(setTechnicians)
        .catch(() => {});
    }
  }, [isFleetManager]);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await serviceRecordService.list({
        search: debouncedSearch || undefined,
        vehicleId: vehicleId || undefined,
        status: status || undefined,
        technicianId: technicianId || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 15,
      });
      setServices(res.services);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load service records"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, vehicleId, status, technicianId, sortBy, sortOrder, page]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, vehicleId, status, technicianId, sortBy, sortOrder]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const blob = await serviceRecordService.exportCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "fleet-service-history.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to export service history"));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Service Records
          </h1>
          <p className="text-sm text-slate-500">
            {isFleetManager
              ? "Search, filter, schedule, and track maintenance across the fleet."
              : "View and update service records assigned to you."}
          </p>
        </div>

        {isFleetManager && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={handleExportCsv} loading={exporting}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateModalOpen(true)}>
              <Plus className="h-4 w-4" />
              New Service Record
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search work description or registration..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <SelectField
            aria-label="Filter by vehicle"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="">All vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} ({v.make})
              </option>
            ))}
          </SelectField>

          <SelectField
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="DUE">Due</option>
            <option value="BOOKED">Booked</option>
            <option value="IN_SERVICE">In Service</option>
            <option value="COMPLETED">Completed</option>
          </SelectField>

          {isFleetManager ? (
            <SelectField
              aria-label="Filter by technician"
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
            >
              <option value="">All technicians</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
          ) : (
            <SelectField
              aria-label="Sort by"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(":");
                setSortBy(field);
                setSortOrder(dir);
              }}
            >
              <option value="updatedAt:desc">Last updated (newest)</option>
              <option value="updatedAt:asc">Last updated (oldest)</option>
              <option value="scheduledDate:asc">Scheduled date (soonest)</option>
              <option value="scheduledDate:desc">Scheduled date (latest)</option>
              <option value="status:asc">Status (Due → Completed)</option>
              <option value="status:desc">Status (Completed → Due)</option>
            </SelectField>
          )}
        </div>

        {isFleetManager && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs text-slate-600">
            <span className="font-medium tabular-nums">
              {meta.total} matching record(s)
            </span>
            <div className="flex items-center gap-2">
              <span>Sort:</span>
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, dir] = e.target.value.split(":");
                  setSortBy(field);
                  setSortOrder(dir);
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <option value="updatedAt:desc">Last updated (newest)</option>
                <option value="updatedAt:asc">Last updated (oldest)</option>
                <option value="scheduledDate:asc">Scheduled date (soonest)</option>
                <option value="scheduledDate:desc">Scheduled date (latest)</option>
                <option value="status:asc">Status (Due → Completed)</option>
                <option value="status:desc">Status (Completed → Due)</option>
              </select>
            </div>
          </div>
        )}

        {loading ? (
          <LoadingState message="Loading service records..." />
        ) : services.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Wrench}
              title="No matching service records"
              description="Try clearing your search or adjusting the status, vehicle, or technician filters."
            />
          </div>
        ) : (
          <>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Description</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Technicians</TableHeaderCell>
                  <TableHeaderCell>Last Updated</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {services.map((record) => (
                  <TableRow
                    key={record.id}
                    onClick={() => navigate(`/services/${record.id}`)}
                  >
                    <TableCell className="whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {record.vehicle?.registrationNumber}
                      </div>
                      <div className="text-xs text-slate-500">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-sm">
                      <p className="line-clamp-2 font-medium text-slate-900">
                        {record.description}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {formatDate(record.scheduledDate)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {record.assignedTechnicians?.length > 0
                        ? record.assignedTechnicians.map((t) => t.name).join(", ")
                        : "Unassigned"}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 tabular-nums">
                      {formatDateTime(record.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {services.length} of {meta.total} total match(es)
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

      {isFleetManager && (
        <CreateServiceModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onCreated={(created) => {
            refreshAlertCount?.();
            navigate(`/services/${created.id}`);
          }}
        />
      )}
    </div>
  );
}
