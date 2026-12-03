import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardCheck, Search } from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { extractErrorMessage } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate } from "../utils/formatters";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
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

export function AssignedServicesPage() {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await serviceRecordService.listAssigned({
        search: debouncedSearch || undefined,
        status: status || undefined,
        sortBy: "scheduledDate",
        sortOrder: "asc",
        page,
        limit: 15,
      });
      setServices(res.services);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load assigned service records"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    loadAssigned();
  }, [loadAssigned]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          My Assigned Services
        </h1>
        <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
          Every maintenance record assigned to you across the fleet. Open a record to update work notes or advance status.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-stone-200/80 p-4 sm:flex-row sm:items-center dark:border-zinc-800">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search your assigned records..."
              aria-label="Search assigned services"
              className="min-h-[40px] w-full rounded-[4px] border border-[#63595C]/22 bg-white py-2 pl-9 pr-3 text-sm text-[#241F21] placeholder:text-[#63595C]/55 focus:border-[#4C8577] focus:outline-none focus:ring-2 focus:ring-[#4C8577]/20 dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC] dark:placeholder:text-[#B0A6A9]/50"
            />
          </div>

          <SelectField
            aria-label="Filter assigned status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="">All Statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="IN_SERVICE">In Service</option>
            <option value="COMPLETED">Completed</option>
            <option value="DUE">Due</option>
          </SelectField>
        </div>

        {loading ? (
          <LoadingState message="Loading your assigned services..." />
        ) : services.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ClipboardCheck}
              title="No assigned service records"
              description="Records assigned to you by a fleet manager will appear here."
            />
          </div>
        ) : (
          <>
            {/* Mobile cards */}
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
                      <div className="font-mono text-sm font-semibold text-[#241F21] dark:text-[#F5F2EC]">
                        {record.vehicle?.registrationNumber}
                      </div>
                      <div className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </div>
                    </div>
                    <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                  </div>
                  <p className="text-xs font-medium text-[#241F21] dark:text-[#E8E2DA]">
                    {record.description}
                  </p>
                  <div className="flex justify-between font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                    <span>Scheduled: {formatDate(record.scheduledDate)}</span>
                    <span>Updated: {formatDate(record.updatedAt)}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop table */}
            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Work Description</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Scheduled Date</TableHeaderCell>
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
                    <TableCell className="max-w-md text-xs font-medium text-[#241F21] dark:text-[#E8E2DA]">
                      {record.description}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatDate(record.scheduledDate)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#63595C] tabular-nums dark:text-[#B0A6A9]">
                      {formatDate(record.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#63595C]/12 px-4 py-3 text-xs text-[#63595C] sm:px-5 dark:border-[#DECDF5]/10 dark:text-[#B0A6A9]">
              <span className="font-mono tabular-nums">
                Showing {services.length} of {meta.total} assigned record(s)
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
    </div>
  );
}
