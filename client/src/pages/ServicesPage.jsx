import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { Download, Plus, RotateCcw, Search, Wrench } from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { vehicleService } from "../services/vehicleService";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate } from "../utils/formatters";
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
  const [searchParams] = useSearchParams();
  const { isFleetManager } = useAuth();
  const { refreshAlertCount } = useOutletContext() || {};

  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [vehicles, setVehicles] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [vehicleId, setVehicleId] = useState("");
  const [status, setStatus] = useState(() => searchParams.get("status") || "");
  const [technicianId, setTechnicianId] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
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
        overdue: overdueOnly ? "true" : undefined,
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
  }, [debouncedSearch, vehicleId, status, technicianId, overdueOnly, sortBy, sortOrder, page]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, vehicleId, status, technicianId, overdueOnly, sortBy, sortOrder]);

  function handleResetFilters() {
    setSearchInput("");
    setVehicleId("");
    setStatus("");
    setTechnicianId("");
    setOverdueOnly(false);
    setSortBy("updatedAt");
    setSortOrder("desc");
    setPage(1);
  }

  async function handleExportCsv() {
    setExporting(true);
    setExportMessage("");
    setError("");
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
      setExportMessage("Exported full service history CSV.");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to export service history"));
    } finally {
      setExporting(false);
    }
  }

  const hasActiveFilters = Boolean(
    searchInput || vehicleId || status || technicianId || overdueOnly
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Service Records
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            {isFleetManager
              ? "Search, filter, schedule, and track maintenance across the fleet."
              : "View and update service records assigned to you."}
          </p>
        </div>

        {isFleetManager && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv} loading={exporting}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button size="sm" onClick={() => setCreateModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New Service Record
            </Button>
          </div>
        )}
      </div>

      {exportMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
          {exportMessage}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-2.5 border-b border-stone-200/80 p-4 sm:grid-cols-2 lg:grid-cols-6 dark:border-zinc-800">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search work description or registration..."
              aria-label="Search service records"
              className="min-h-[40px] w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <SelectField
            aria-label="Filter by vehicle"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="">All Vehicles</option>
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
            <option value="">All Statuses</option>
            <option value="DUE">Due</option>
            <option value="BOOKED">Booked</option>
            <option value="IN_SERVICE">In Service</option>
            <option value="COMPLETED">Completed</option>
          </SelectField>

          {isFleetManager && (
            <SelectField
              aria-label="Filter by technician"
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
            >
              <option value="">All Technicians</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
          )}

          <SelectField
            aria-label="Sort service records"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(":");
              setSortBy(field);
              setSortOrder(dir);
            }}
          >
            <option value="updatedAt:desc">Sort: Last Updated (Newest)</option>
            <option value="updatedAt:asc">Sort: Last Updated (Oldest)</option>
            <option value="scheduledDate:asc">Sort: Scheduled (Soonest)</option>
            <option value="scheduledDate:desc">Sort: Scheduled (Latest)</option>
            <option value="status:asc">Sort: Status (Due → Done)</option>
            <option value="status:desc">Sort: Status (Done → Due)</option>
          </SelectField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 bg-stone-50/50 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono font-medium tabular-nums">
              {meta.total} matching record(s)
            </span>
            <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-stone-300 accent-rose-600 dark:border-zinc-700"
              />
              Overdue only
            </label>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Clear filters
            </button>
          )}
        </div>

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
            {/* Mobile card layout */}
            <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
              {services.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => navigate(`/services/${record.id}`)}
                  className="block w-full space-y-2 p-4 text-left hover:bg-stone-50 dark:hover:bg-zinc-800/40 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {record.vehicle?.registrationNumber}
                      </span>
                      <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </span>
                    </div>
                    <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                  </div>
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    {record.description}
                  </p>
                  <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span>Scheduled: {formatDate(record.scheduledDate)}</span>
                    <span>
                      {record.assignedTechnicians?.length > 0
                        ? record.assignedTechnicians.map((t) => t.name).join(", ")
                        : "Unassigned"}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop table matching Reference Image 3 */}
            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Work Description</TableHeaderCell>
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
                      <div className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                        {record.vehicle?.registrationNumber}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-sm">
                      <p className="line-clamp-2 text-xs font-medium leading-relaxed text-zinc-800 dark:text-zinc-200">
                        {record.description}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums">
                      {formatDate(record.scheduledDate)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {record.assignedTechnicians?.length > 0
                        ? record.assignedTechnicians.map((t) => t.name).join(", ")
                        : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      {formatDate(record.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 px-4 py-3 text-xs text-zinc-500 sm:px-5 dark:border-zinc-800 dark:text-zinc-400">
              <span className="font-mono tabular-nums">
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
