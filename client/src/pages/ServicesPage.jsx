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
          <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            Service Records
          </h1>
          <p className="mt-0.5 text-xs text-[#63595C] sm:text-sm dark:text-[#B0A6A9]">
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
        <div className="rounded-lg border border-[#4C8577]/25 bg-[#4C8577]/10 px-4 py-2.5 text-xs font-medium text-[#2D554B] dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15 dark:text-[#BCE0D6]">
          {exportMessage}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-2.5 border-b border-[#63595C]/12 p-4 sm:grid-cols-2 lg:grid-cols-6 dark:border-[#DECDF5]/10">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#63595C]/60 dark:text-[#B0A6A9]/60" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search work description or registration..."
              aria-label="Search service records"
              className="min-h-[40px] w-full rounded-[4px] border border-[#63595C]/22 bg-white py-2 pl-9 pr-3 text-sm text-[#241F21] placeholder:text-[#63595C]/55 focus:border-[#4C8577] focus:outline-none focus:ring-2 focus:ring-[#4C8577]/20 dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC] dark:placeholder:text-[#B0A6A9]/50"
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#63595C]/12 bg-[#F7F4EE]/65 px-4 py-2 text-xs text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617]/70 dark:text-[#B0A6A9]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono font-medium tabular-nums">
              {meta.total} matching record(s)
            </span>
            <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#63595C]/30 accent-[#4C8577] dark:border-[#DECDF5]/25"
              />
              Overdue only
            </label>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#4C8577] hover:text-[#3B6A5E] dark:text-[#7BB5A7] dark:hover:text-[#BCE0D6] cursor-pointer"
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
            <div className="divide-y divide-[#63595C]/12 md:hidden dark:divide-[#DECDF5]/10">
              {services.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => navigate(`/services/${record.id}`)}
                  className="block w-full space-y-2 p-4 text-left transition-colors duration-150 hover:bg-[#DECDF5]/16 dark:hover:bg-[#DECDF5]/5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-semibold text-[#241F21] dark:text-[#F5F2EC]">
                        {record.vehicle?.registrationNumber}
                      </span>
                      <span className="ml-2 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </span>
                    </div>
                    <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                  </div>
                  <p className="text-xs font-medium text-[#241F21] dark:text-[#E8E2DA]">
                    {record.description}
                  </p>
                  <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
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
                      <div className="font-mono font-semibold text-[#241F21] dark:text-[#F5F2EC]">
                        {record.vehicle?.registrationNumber}
                      </div>
                      <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-sm">
                      <p className="line-clamp-2 text-xs font-medium leading-relaxed text-[#241F21] dark:text-[#E8E2DA]">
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
                    <TableCell className="whitespace-nowrap font-mono text-xs text-[#63595C] tabular-nums dark:text-[#B0A6A9]">
                      {formatDate(record.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#63595C]/12 px-4 py-3 text-xs text-[#63595C] sm:px-5 dark:border-[#DECDF5]/10 dark:text-[#B0A6A9]">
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
