import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardCheck, Search } from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { extractErrorMessage } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate, formatDateTime } from "../utils/formatters";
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
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          My Assigned Services
        </h1>
        <p className="text-sm text-slate-500">
          Every maintenance record assigned to you across the fleet. Open a record to update its work description, add notes, or advance service status.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search your assigned records..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <SelectField
            aria-label="Filter assigned status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="">All statuses</option>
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
            <Table>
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
                      <div className="font-semibold text-slate-900">
                        {record.vehicle?.registrationNumber}
                      </div>
                      <div className="text-xs text-slate-500">
                        {record.vehicle?.make} {record.vehicle?.model}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md font-medium text-slate-900">
                      {record.description}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} isOverdue={record.isOverdue} />
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {formatDate(record.scheduledDate)}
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
    </div>
  );
}
