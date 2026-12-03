import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Plus } from "lucide-react";
import { operationsService } from "../services/operationsService";
import { vehicleService } from "../services/vehicleService";
import { extractErrorMessage } from "../services/api";
import { formatDate, formatMiles } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { InputField, SelectField, TextareaField } from "../components/ui/FormField";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";

const STATUS_BADGE_MAP = {
  PASS: { variant: "emerald", label: "Pass" },
  NEEDS_ATTENTION: { variant: "amber", label: "Needs Attention" },
  FAIL: { variant: "rose", label: "Fail" },
};

const TYPE_LABELS = {
  PRE_TRIP: "Pre-Trip Check",
  BAY_SAFETY: "Bay Safety Audit",
  POST_SERVICE: "Post-Service QC",
};

export function InspectionsPage() {
  const [data, setData] = useState({
    inspections: [],
    template: [],
    summary: { total: 0, passCount: 0, warnCount: 0, failCount: 0 },
  });
  const [vehicles, setVehicles] = useState([]);
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [formVehicleId, setFormVehicleId] = useState("");
  const [formType, setFormType] = useState("PRE_TRIP");
  const [formOdometer, setFormOdometer] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formItems, setFormItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    vehicleService
      .list({ archived: "false", limit: 100 })
      .then((res) => setVehicles(res.vehicles || []))
      .catch(() => {});
  }, []);

  const loadInspections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await operationsService.listInspections({
        vehicleId: vehicleFilter || undefined,
        overallStatus: statusFilter || undefined,
        limit: 50,
      });
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load inspection checklists"));
    } finally {
      setLoading(false);
    }
  }, [vehicleFilter, statusFilter]);

  useEffect(() => {
    loadInspections();
  }, [loadInspections]);

  function openNewChecklistModal() {
    const first = vehicles[0];
    setModalError("");
    setFormVehicleId(first?.id || "");
    setFormType("PRE_TRIP");
    setFormOdometer(first ? String(first.currentOdometer) : "");
    setFormNotes("");
    setFormItems(
      (data.template || []).map((item) => ({
        key: item.key,
        label: item.label,
        status: "PASS",
        remark: "",
      }))
    );
    setModalOpen(true);
  }

  function updateChecklistItem(idx, patch) {
    setFormItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);
    try {
      await operationsService.createInspection({
        vehicleId: formVehicleId,
        inspectionType: formType,
        odometer: Number(formOdometer),
        items: formItems,
        notes: formNotes.trim() || null,
      });
      setModalOpen(false);
      await loadInspections();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to save vehicle inspection"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            Vehicle Inspection Checklists
          </h1>
          <p className="mt-0.5 text-xs text-[#63595C] sm:text-sm dark:text-[#B0A6A9]">
            Pre-trip, bay safety, and post-service checklists across brakes, tyres, fluids, lighting, and RTO documents.
          </p>
        </div>

        <Button
          size="sm"
          onClick={openNewChecklistModal}
          disabled={vehicles.length === 0 || (data.template || []).length === 0}
        >
          <Plus className="h-3.5 w-3.5" />
          New Inspection
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Total Checklists
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {data.summary.total}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Passed
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#4C8577] tabular-nums dark:text-[#7BB5A7]">
              {data.summary.passCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Needs Attention
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#8C7141] tabular-nums dark:text-[#E2CEAA]">
              {data.summary.warnCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Failed / Held
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#9F3A3A] tabular-nums dark:text-[#FCA5A5]">
              {data.summary.failCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-[#63595C]/12 p-4 sm:flex-row sm:items-center dark:border-[#DECDF5]/10">
          <SelectField
            aria-label="Filter inspections by vehicle"
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="w-full sm:w-64"
          >
            <option value="">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} — {v.make} {v.model}
              </option>
            ))}
          </SelectField>

          <SelectField
            aria-label="Filter inspections by result"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="">All Results</option>
            <option value="PASS">Pass</option>
            <option value="NEEDS_ATTENTION">Needs Attention</option>
            <option value="FAIL">Fail</option>
          </SelectField>
        </div>

        {loading ? (
          <div className="p-6">
            <LoadingState message="Loading inspection checklists..." />
          </div>
        ) : data.inspections.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No inspection checklists found"
            description="Complete a pre-trip or bay safety inspection checklist for a vehicle."
          />
        ) : (
          <div className="divide-y divide-[#63595C]/12 dark:divide-[#DECDF5]/10">
            {data.inspections.map((ins) => {
              const badge = STATUS_BADGE_MAP[ins.overallStatus] || STATUS_BADGE_MAP.PASS;
              const items = Array.isArray(ins.items) ? ins.items : [];
              return (
                <div key={ins.id} className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/vehicles/${ins.vehicle?.id}`}
                        className="font-mono text-sm font-semibold text-[#4C8577] underline decoration-[#C6AE82]/50 underline-offset-2 dark:text-[#7BB5A7]"
                      >
                        {ins.vehicle?.registrationNumber}
                      </Link>
                      <span className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {ins.vehicle?.make} {ins.vehicle?.model}
                      </span>
                      <Badge variant={badge.variant} dot>
                        {badge.label}
                      </Badge>
                      <Badge variant="slate">{TYPE_LABELS[ins.inspectionType] || ins.inspectionType}</Badge>
                    </div>
                    <div className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {formatDate(ins.inspectedAt)} · {formatMiles(ins.odometer)} · By {ins.inspector?.name}
                    </div>
                  </div>

                  {ins.notes && (
                    <p className="text-xs text-[#63595C] dark:text-[#D1C8CA]">{ins.notes}</p>
                  )}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => {
                      const dotClass =
                        item.status === "FAIL"
                          ? "bg-[#9F3A3A] dark:bg-[#FCA5A5]"
                          : item.status === "WARN"
                          ? "bg-[#C6AE82] dark:bg-[#E2CEAA]"
                          : "bg-[#4C8577] dark:bg-[#7BB5A7]";
                      return (
                        <div
                          key={item.key}
                          className="rounded-[4px] border border-[#63595C]/12 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-[#DECDF5]/10 dark:bg-[#151314]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#241F21] dark:text-[#E8E2DA]">
                              {item.label}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold text-[#63595C] dark:text-[#B0A6A9]">
                              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                              {item.status}
                            </span>
                          </div>
                          {item.remark && (
                            <p className="mt-1 text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                              {item.remark}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* New Inspection Checklist Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Vehicle Inspection Checklist"
        description="Inspect vehicle safety systems. Overall status (Pass / Needs Attention / Fail) is computed automatically."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="inspection-form" loading={submitting}>
              Submit Inspection
            </Button>
          </>
        }
      >
        <form id="inspection-form" onSubmit={handleSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-3 py-2 text-xs text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SelectField
              id="insp-vehicle"
              label="Vehicle"
              value={formVehicleId}
              onChange={(e) => {
                const v = vehicles.find((item) => item.id === e.target.value);
                setFormVehicleId(e.target.value);
                if (v) setFormOdometer(String(v.currentOdometer));
              }}
              required
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.make} {v.model}
                </option>
              ))}
            </SelectField>
            <SelectField
              id="insp-type"
              label="Inspection Type"
              value={formType}
              onChange={(e) => setFormType(e.target.value)}
            >
              <option value="PRE_TRIP">Pre-Trip Check</option>
              <option value="BAY_SAFETY">Bay Safety Audit</option>
              <option value="POST_SERVICE">Post-Service QC</option>
            </SelectField>
            <InputField
              id="insp-odo"
              label="Odometer (km)"
              type="number"
              min={0}
              value={formOdometer}
              onChange={(e) => setFormOdometer(e.target.value)}
              required
            />
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {formItems.map((item, idx) => (
              <div
                key={item.key}
                className="rounded-[4px] border border-[#63595C]/15 bg-[#FAF9F6] p-3 dark:border-[#DECDF5]/12 dark:bg-[#151314]"
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <span className="text-xs font-medium text-[#241F21] dark:text-[#F5F2EC]">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {["PASS", "WARN", "FAIL"].map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => updateChecklistItem(idx, { status: choice })}
                        className={`rounded-[3px] px-2.5 py-1 font-mono text-[11px] font-semibold transition-all duration-150 cursor-pointer ${
                          item.status === choice
                            ? choice === "FAIL"
                              ? "bg-[#9F3A3A] text-white"
                              : choice === "WARN"
                              ? "bg-[#C6AE82] text-[#241F21]"
                              : "bg-[#4C8577] text-white"
                            : "border border-[#63595C]/18 bg-white text-[#63595C] hover:text-[#241F21] dark:border-[#DECDF5]/15 dark:bg-[#1D1A1B] dark:text-[#B0A6A9]"
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={item.remark}
                  onChange={(e) => updateChecklistItem(idx, { remark: e.target.value })}
                  placeholder="Optional inspector remark..."
                  className="mt-2 w-full rounded-[3px] border border-[#63595C]/18 bg-white px-2.5 py-1 text-xs text-[#241F21] placeholder:text-[#63595C]/55 focus:border-[#4C8577] focus:outline-none dark:border-[#DECDF5]/15 dark:bg-[#1D1A1B] dark:text-[#E8E2DA]"
                />
              </div>
            ))}
          </div>

          <TextareaField
            id="insp-notes"
            label="Overall Summary Notes (optional)"
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            rows={2}
          />
        </form>
      </Modal>
    </div>
  );
}
