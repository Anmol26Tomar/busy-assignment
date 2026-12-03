import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit2,
  Lock,
  MessageSquarePlus,
  Package,
  PlayCircle,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { operationsService } from "../services/operationsService";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import {
  TIMELINE_EVENT_LABELS,
  formatDate,
  formatDateTime,
  formatInr,
  formatMiles,
  toDateInputValue,
} from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { InputField, SelectField, TextareaField } from "../components/ui/FormField";
import { DatePickerField } from "../components/ui/DatePickerField";
import { LoadingState } from "../components/ui/Spinner";
import { StatusBadge } from "../components/common/StatusBadge";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

export function ServiceDetailPage() {
  const { id } = useParams();
  const { isFleetManager } = useAuth();
  const { refreshAlertCount } = useOutletContext() || {};

  const [record, setRecord] = useState(null);
  const [allTechnicians, setAllTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [savingDesc, setSavingDesc] = useState(false);

  const [techToAssign, setTechToAssign] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [unassignTarget, setUnassignTarget] = useState(null);
  const [unassigning, setUnassigning] = useState(false);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookDate, setBookDate] = useState("");
  const [bookTechIds, setBookTechIds] = useState([]);
  const [bookNote, setBookNote] = useState("");

  const [inServiceConfirmOpen, setInServiceConfirmOpen] = useState(false);

  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeDate, setCompleteDate] = useState(toDateInputValue(new Date()));
  const [completeOdometer, setCompleteOdometer] = useState("");
  const [completeLaborCost, setCompleteLaborCost] = useState("0");
  const [completeNote, setCompleteNote] = useState("");
  const [transitioning, setTransitioning] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const [partsCatalog, setPartsCatalog] = useState([]);
  const [selectedPartId, setSelectedPartId] = useState("");
  const [partQty, setPartQty] = useState("1");
  const [addingPart, setAddingPart] = useState(false);

  const loadRecord = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await serviceRecordService.getById(id);
      setRecord(data);
      setDescDraft(data.description);
      setCompleteOdometer(String(data.vehicle?.currentOdometer ?? ""));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load service record"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRecord();
    operationsService
      .listParts()
      .then((res) => setPartsCatalog(res.parts || []))
      .catch(() => {});
    if (isFleetManager) {
      authService
        .listUsers({ role: "TECHNICIAN" })
        .then(setAllTechnicians)
        .catch(() => {});
    }
  }, [loadRecord, isFleetManager]);

  async function handleAttachPart(e) {
    e.preventDefault();
    if (!selectedPartId) return;
    setActionError("");
    setAddingPart(true);
    try {
      await operationsService.attachPartToService(id, {
        partId: selectedPartId,
        quantity: Number(partQty),
      });
      setSelectedPartId("");
      setPartQty("1");
      const [updatedParts] = await Promise.all([operationsService.listParts(), loadRecord()]);
      setPartsCatalog(updatedParts.parts || []);
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to link part to service record"));
    } finally {
      setAddingPart(false);
    }
  }

  async function handleRemovePartUsage(usageId) {
    setActionError("");
    try {
      await operationsService.removePartFromService(id, usageId);
      const [updatedParts] = await Promise.all([operationsService.listParts(), loadRecord()]);
      setPartsCatalog(updatedParts.parts || []);
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to return part to inventory"));
    }
  }

  async function handleSaveDescription(e) {
    e.preventDefault();
    setActionError("");
    setSavingDesc(true);
    try {
      const updated = await serviceRecordService.update(id, {
        description: descDraft.trim(),
      });
      setRecord(updated);
      setEditingDesc(false);
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to update description"));
    } finally {
      setSavingDesc(false);
    }
  }

  async function handleAssignTechnician(e) {
    e.preventDefault();
    if (!techToAssign) return;
    setActionError("");
    setAssigning(true);
    try {
      const updated = await serviceRecordService.assignTechnicians(id, [techToAssign]);
      setRecord(updated);
      setTechToAssign("");
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to assign technician"));
    } finally {
      setAssigning(false);
    }
  }

  async function handleConfirmUnassign() {
    if (!unassignTarget) return;
    setActionError("");
    setUnassigning(true);
    try {
      const updated = await serviceRecordService.unassignTechnician(id, unassignTarget.id);
      setRecord(updated);
      setUnassignTarget(null);
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to remove technician"));
      setUnassignTarget(null);
    } finally {
      setUnassigning(false);
    }
  }

  async function handleBookSubmit(e) {
    e.preventDefault();
    setActionError("");
    setTransitioning(true);
    try {
      const updated = await serviceRecordService.transition(id, {
        status: "BOOKED",
        scheduledDate: new Date(bookDate).toISOString(),
        ...(bookTechIds.length > 0 ? { technicianIds: bookTechIds } : {}),
        ...(bookNote.trim() ? { note: bookNote.trim() } : {}),
      });
      setRecord(updated);
      setBookModalOpen(false);
      setBookNote("");
      setBookTechIds([]);
      refreshAlertCount?.();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to book service"));
    } finally {
      setTransitioning(false);
    }
  }

  async function handleMoveToInService() {
    setActionError("");
    setTransitioning(true);
    try {
      const updated = await serviceRecordService.transition(id, {
        status: "IN_SERVICE",
      });
      setRecord(updated);
      setInServiceConfirmOpen(false);
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to move service to In Service"));
      setInServiceConfirmOpen(false);
    } finally {
      setTransitioning(false);
    }
  }

  async function handleCompleteSubmit(e) {
    e.preventDefault();
    setActionError("");
    setTransitioning(true);
    try {
      const updated = await serviceRecordService.transition(id, {
        status: "COMPLETED",
        serviceDate: new Date(completeDate).toISOString(),
        completedOdometer: Number(completeOdometer),
        laborCostInr: Number(completeLaborCost) || 0,
        ...(completeNote.trim() ? { note: completeNote.trim() } : {}),
      });
      setRecord(updated);
      setCompleteModalOpen(false);
      setCompleteNote("");
      refreshAlertCount?.();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to complete service"));
    } finally {
      setTransitioning(false);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setActionError("");
    setAddingNote(true);
    try {
      await serviceRecordService.addNote(id, noteText.trim());
      setNoteText("");
      await loadRecord();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to add note"));
    } finally {
      setAddingNote(false);
    }
  }

  if (loading) return <LoadingState message="Loading service record..." />;

  if (error && !record) {
    return (
      <div className="space-y-4">
        <Link
          to={isFleetManager ? "/services" : "/my-services"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#63595C] hover:underline dark:text-[#B0A6A9]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to service records
        </Link>
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] p-4 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      </div>
    );
  }

  const assignedIds = new Set((record.assignedTechnicians || []).map((t) => t.id));
  const unassignedTechnicians = allTechnicians.filter((t) => !assignedIds.has(t.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <Link
            to={isFleetManager ? "/services" : "/my-services"}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#63595C] transition-colors hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isFleetManager ? "Back to Service Records" : "Back to My Assigned Services"}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
              <span className="font-mono">{record.vehicle?.registrationNumber}</span> — Service Record
            </h1>
            <StatusBadge status={record.status} isOverdue={record.isOverdue} />
          </div>
          <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
            <Link
              to={`/vehicles/${record.vehicle?.id}`}
              className="font-medium text-[#4C8577] underline decoration-[#C6AE82]/50 underline-offset-2 hover:decoration-[#4C8577] dark:text-[#7BB5A7]"
            >
              {record.vehicle?.year ? `${record.vehicle.year} ` : ""}
              {record.vehicle?.make} {record.vehicle?.model}
            </Link>{" "}
            · Current odometer:{" "}
            <span className="font-mono font-medium text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {formatMiles(record.vehicle?.currentOdometer)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {record.status === "DUE" && isFleetManager && (
            <Button
              size="sm"
              onClick={() => {
                setActionError("");
                setBookDate(toDateInputValue(new Date(Date.now() + 86400000)));
                setBookModalOpen(true);
              }}
            >
              <CalendarCheck className="h-4 w-4" />
              Book Service
            </Button>
          )}
          {record.status === "DUE" && !isFleetManager && (
            <span className="rounded-md border border-[#C6AE82]/45 bg-[#C6AE82]/16 px-3 py-1.5 text-xs font-medium text-[#7B653D] dark:border-[#C6AE82]/35 dark:bg-[#C6AE82]/18 dark:text-[#E2CEAA]">
              Waiting for a Fleet Manager to book a scheduled date
            </span>
          )}
          {record.status === "BOOKED" && (
            <Button
              size="sm"
              onClick={() => {
                setActionError("");
                setInServiceConfirmOpen(true);
              }}
            >
              <PlayCircle className="h-4 w-4" />
              Start Service
            </Button>
          )}
          {record.status === "IN_SERVICE" && (
            <Button
              size="sm"
              onClick={() => {
                setActionError("");
                setCompleteDate(toDateInputValue(new Date()));
                setCompleteOdometer(String(record.vehicle?.currentOdometer ?? ""));
                setCompleteLaborCost(String(record.laborCostInr ?? 0));
                setCompleteModalOpen(true);
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Complete Service
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>Work Description</CardTitle>
              {record.status !== "COMPLETED" && !editingDesc && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDescDraft(record.description);
                    setEditingDesc(true);
                  }}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit Description
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {editingDesc ? (
                <form onSubmit={handleSaveDescription} className="space-y-3">
                  <TextareaField
                    id="edit-desc"
                    value={descDraft}
                    onChange={(e) => setDescDraft(e.target.value)}
                    rows={3}
                    required
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingDesc(false)}
                      disabled={savingDesc}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" loading={savingDesc}>
                      Save Description
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {record.description}
                </p>
              )}

              <div className="grid grid-cols-2 gap-4 border-t border-stone-200/70 pt-4 text-xs sm:grid-cols-4 dark:border-zinc-800">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Due Since
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatDate(record.dueSince)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Scheduled Date
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatDate(record.scheduledDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Service Date
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatDate(record.serviceDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Completion Odometer
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {formatMiles(record.completedOdometer)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Activity Timeline</CardTitle>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                  <Lock className="h-3 w-3" />
                  Append-only audit history — entries cannot be edited or deleted
                </p>
              </div>
              <Badge variant="slate" className="font-mono">
                {record.timelineEvents?.length || 0} events
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-4">
                {(record.timelineEvents || []).map((event) => (
                  <div
                    key={event.id}
                    className="relative border-l-2 border-[#63595C]/18 pl-4 pb-1 dark:border-[#DECDF5]/14"
                  >
                    <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-[#4C8577] dark:bg-[#7BB5A7]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {TIMELINE_EVENT_LABELS[event.eventType] || event.eventType}
                        </span>
                        {event.eventType === "STATUS_CHANGED" && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {event.previousStatus} → {event.newStatus}
                          </span>
                        )}
                        {event.targetTechnician && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                            {event.targetTechnician.name}
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 font-mono text-[11px] text-zinc-400 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.note && (
                      <p className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">
                        {event.note}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      By {event.actor?.name || "System"} ({event.actor?.role})
                    </p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddNote}
                className="border-t border-stone-200/70 pt-4 space-y-2.5 dark:border-zinc-800"
              >
                <TextareaField
                  id="timeline-note"
                  label="Add Timeline Note"
                  placeholder="Record inspection findings, parts used, or technician notes..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={2}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    loading={addingNote}
                    disabled={!noteText.trim()}
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Post Note
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assigned Technicians</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {record.assignedTechnicians?.length > 0 ? (
                <ul className="divide-y divide-stone-200/70 dark:divide-zinc-800">
                  {record.assignedTechnicians.map((tech) => (
                    <li
                      key={tech.id}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {tech.name}
                          </p>
                          {tech.employeeId && (
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              {tech.employeeId}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {tech.specialty || tech.email}
                        </p>
                        {(tech.phone || tech.availability || tech.location) && (
                          <p className="mt-0.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                            {[tech.availability, tech.location, tech.phone].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      {isFleetManager && record.status !== "COMPLETED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUnassignTarget(tech)}
                          title="Remove technician"
                          aria-label={`Remove ${tech.name}`}
                        >
                          <UserMinus className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No technicians assigned yet.
                </p>
              )}

              {isFleetManager && record.status !== "COMPLETED" && (
                <form
                  onSubmit={handleAssignTechnician}
                  className="border-t border-stone-200/70 pt-4 space-y-2.5 dark:border-zinc-800"
                >
                  <SelectField
                    id="assign-tech-select"
                    label="Assign Technician"
                    value={techToAssign}
                    onChange={(e) => setTechToAssign(e.target.value)}
                  >
                    <option value="">Select technician...</option>
                    {unassignedTechnicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.employeeId ? ` (${t.employeeId}` : " ("}
                        {t.availability ? ` · ${t.availability}` : ` · ${t.email}`}
                        {")"}
                      </option>
                    ))}
                  </SelectField>
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    disabled={!techToAssign}
                    loading={assigning}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign Technician
                  </Button>
                  {record.status === "DUE" && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Assigning keeps this record Due. Click <span className="font-medium">Book Service</span> above to set a scheduled date.
                    </p>
                  )}
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                <CardTitle>Parts &amp; Labor Cost</CardTitle>
              </div>
              <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {formatInr((record.partsCostInr || 0) + (record.laborCostInr || 0))}
              </span>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-[4px] border border-[#63595C]/15 bg-[#FAF9F6] p-2.5 text-xs dark:border-[#DECDF5]/12 dark:bg-[#151314]">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                    Bay Labor
                  </span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatInr(record.laborCostInr || 0)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                    Spare Parts
                  </span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatInr(record.partsCostInr || 0)}
                  </span>
                </div>
              </div>
              {record.partUsages?.length > 0 ? (
                <ul className="divide-y divide-stone-200/70 dark:divide-zinc-800">
                  {record.partUsages.map((usage) => (
                    <li
                      key={usage.id}
                      className="flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {usage.part?.name}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {usage.part?.sku} · {usage.quantity}x @ {formatInr(usage.unitCostInr)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                          {formatInr(usage.quantity * usage.unitCostInr)}
                        </span>
                        {record.status !== "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => handleRemovePartUsage(usage.id)}
                            aria-label={`Return ${usage.part?.name}`}
                            title="Return part to stock"
                            className="rounded p-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No inventory parts linked to this service record yet.
                </p>
              )}

              {record.status !== "COMPLETED" && partsCatalog.length > 0 && (
                <form
                  onSubmit={handleAttachPart}
                  className="border-t border-stone-200/70 pt-3.5 space-y-2.5 dark:border-zinc-800"
                >
                  <SelectField
                    id="service-part-select"
                    label="Issue Part from Inventory"
                    value={selectedPartId}
                    onChange={(e) => setSelectedPartId(e.target.value)}
                  >
                    <option value="">Select part SKU...</option>
                    {partsCatalog.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.stockQty <= 0}>
                        {p.sku} — {p.name} ({p.stockQty} left)
                      </option>
                    ))}
                  </SelectField>
                  <div className="flex items-end gap-2">
                    <InputField
                      id="service-part-qty"
                      label="Qty"
                      type="number"
                      min={1}
                      value={partQty}
                      onChange={(e) => setPartQty(e.target.value)}
                      className="w-24"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="flex-1"
                      disabled={!selectedPartId}
                      loading={addingPart}
                    >
                      Attach Part
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                <CardTitle>Inspections</CardTitle>
              </div>
              <Link
                to="/inspections"
                className="text-xs font-medium text-[#4C8577] hover:underline dark:text-[#7BB5A7]"
              >
                Open Checklists
              </Link>
            </CardHeader>
            <CardContent>
              {record.inspections?.length > 0 ? (
                <ul className="space-y-2.5">
                  {record.inspections.map((ins) => (
                    <li
                      key={ins.id}
                      className="rounded-[4px] border border-[#63595C]/14 bg-[#FAF9F6] p-2.5 text-xs dark:border-[#DECDF5]/12 dark:bg-[#151314]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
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
                      <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatDate(ins.inspectedAt)} · {formatMiles(ins.odometer)} · By{" "}
                        {ins.inspector?.name}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No checklists linked specifically to this job.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title="Book Service Appointment"
        description="Assign a scheduled date and ensure at least one technician is assigned."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setBookModalOpen(false)}
              disabled={transitioning}
            >
              Cancel
            </Button>
            <Button type="submit" form="book-service-form" loading={transitioning}>
              Confirm Booking
            </Button>
          </>
        }
      >
        <form id="book-service-form" onSubmit={handleBookSubmit} className="space-y-4">
          <DatePickerField
            id="book-date"
            label="Scheduled Date"
            value={bookDate}
            onChange={setBookDate}
            required
          />

          {record.assignedTechnicians?.length === 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Assign Technician(s) <span className="text-rose-600">*</span>
              </p>
              <div className="space-y-2 rounded-[4px] border border-[#63595C]/15 bg-[#FAF9F6] p-3 dark:border-[#DECDF5]/12 dark:bg-[#151314]">
                {allTechnicians.map((tech) => (
                  <label
                    key={tech.id}
                    className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={bookTechIds.includes(tech.id)}
                      onChange={() =>
                        setBookTechIds((prev) =>
                          prev.includes(tech.id)
                            ? prev.filter((x) => x !== tech.id)
                            : [...prev, tech.id]
                        )
                      }
                      className="h-4 w-4 rounded border-[#63595C]/30 accent-[#4C8577] dark:border-[#DECDF5]/25"
                    />
                    <span>{tech.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <TextareaField
            id="book-note"
            label="Booking Note (optional)"
            value={bookNote}
            onChange={(e) => setBookNote(e.target.value)}
            rows={2}
          />
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={inServiceConfirmOpen}
        onClose={() => setInServiceConfirmOpen(false)}
        onConfirm={handleMoveToInService}
        loading={transitioning}
        title="Start Service?"
        message="Move this booked record into In Service status? This action will be recorded in the audit timeline."
        confirmLabel="Move to In Service"
      />

      <Modal
        isOpen={completeModalOpen}
        onClose={() => setCompleteModalOpen(false)}
        title="Complete Service"
        description="Completing this service resets the vehicle's date and mileage maintenance intervals."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCompleteModalOpen(false)}
              disabled={transitioning}
            >
              Cancel
            </Button>
            <Button type="submit" form="complete-service-form" loading={transitioning}>
              Complete Service
            </Button>
          </>
        }
      >
        <form id="complete-service-form" onSubmit={handleCompleteSubmit} className="space-y-4">
          <DatePickerField
            id="complete-date"
            label="Service Completion Date"
            value={completeDate}
            onChange={setCompleteDate}
            required
          />
          <InputField
            id="complete-odo"
            label="Odometer Reading at Completion (km)"
            type="number"
            min={record.vehicle?.currentOdometer ?? 0}
            value={completeOdometer}
            onChange={(e) => setCompleteOdometer(e.target.value)}
            hint={`Must be >= current vehicle odometer (${formatMiles(record.vehicle?.currentOdometer)})`}
            required
          />
          <InputField
            id="complete-labor"
            label="Technician Bay Labor Cost (INR)"
            type="number"
            min="0"
            step="50"
            value={completeLaborCost}
            onChange={(e) => setCompleteLaborCost(e.target.value)}
          />
          <TextareaField
            id="complete-note"
            label="Completion Summary (optional)"
            value={completeNote}
            onChange={(e) => setCompleteNote(e.target.value)}
            rows={2}
          />
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(unassignTarget)}
        onClose={() => setUnassignTarget(null)}
        onConfirm={handleConfirmUnassign}
        loading={unassigning}
        title={`Unassign ${unassignTarget?.name}?`}
        message="This technician will no longer have access to this service record, and the removal will be logged permanently in the timeline."
        confirmLabel="Remove Technician"
        confirmVariant="danger"
      />
    </div>
  );
}
