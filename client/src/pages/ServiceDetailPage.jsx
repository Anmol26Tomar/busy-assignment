import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Edit2,
  Lock,
  MessageSquarePlus,
  PlayCircle,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { serviceRecordService } from "../services/serviceRecordService";
import { authService } from "../services/authService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import {
  TIMELINE_EVENT_LABELS,
  formatDate,
  formatDateTime,
  formatMiles,
  toDateInputValue,
} from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { InputField, SelectField, TextareaField } from "../components/ui/FormField";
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

  // Edit description state
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState("");
  const [savingDesc, setSavingDesc] = useState(false);

  // Assignment state
  const [techToAssign, setTechToAssign] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [unassignTarget, setUnassignTarget] = useState(null);
  const [unassigning, setUnassigning] = useState(false);

  // Lifecycle transition modals
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookDate, setBookDate] = useState("");
  const [bookTechIds, setBookTechIds] = useState([]);
  const [bookNote, setBookNote] = useState("");

  const [inServiceConfirmOpen, setInServiceConfirmOpen] = useState(false);

  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeDate, setCompleteDate] = useState(toDateInputValue(new Date()));
  const [completeOdometer, setCompleteOdometer] = useState("");
  const [completeNote, setCompleteNote] = useState("");
  const [transitioning, setTransitioning] = useState(false);

  // Timeline note state
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);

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
    if (isFleetManager) {
      authService
        .listUsers({ role: "TECHNICIAN" })
        .then(setAllTechnicians)
        .catch(() => {});
    }
  }, [loadRecord, isFleetManager]);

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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to service records
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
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
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isFleetManager ? "Back to Service Records" : "Back to My Assigned Services"}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {record.vehicle?.registrationNumber} — Service Record
            </h1>
            <StatusBadge status={record.status} isOverdue={record.isOverdue} />
          </div>
          <p className="text-xs text-slate-500">
            <Link
              to={`/vehicles/${record.vehicle?.id}`}
              className="font-medium text-blue-600 hover:underline"
            >
              {record.vehicle?.year ? `${record.vehicle.year} ` : ""}
              {record.vehicle?.make} {record.vehicle?.model}
            </Link>{" "}
            · Current odometer:{" "}
            <span className="font-medium text-slate-700 tabular-nums">
              {formatMiles(record.vehicle?.currentOdometer)}
            </span>
          </p>
        </div>

        {/* Lifecycle controls */}
        <div className="flex flex-wrap items-center gap-2">
          {record.status === "DUE" && isFleetManager && (
            <Button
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
          {record.status === "BOOKED" && (
            <Button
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
              onClick={() => {
                setActionError("");
                setCompleteDate(toDateInputValue(new Date()));
                setCompleteOdometer(String(record.vehicle?.currentOdometer ?? ""));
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
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column: Work description & metadata */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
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
                <p className="text-sm leading-relaxed text-slate-800">
                  {record.description}
                </p>
              )}

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-500">Due Since</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDate(record.dueSince)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Scheduled Date</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDate(record.scheduledDate)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Service Date</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDate(record.serviceDate)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Completion Odometer</p>
                  <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {formatMiles(record.completedOdometer)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Immutable Activity Timeline */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Activity Timeline</CardTitle>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <Lock className="h-3 w-3" />
                  Append-only audit history — entries cannot be edited or deleted
                </p>
              </div>
              <Badge variant="slate">{record.timelineEvents?.length || 0} events</Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-4">
                {(record.timelineEvents || []).map((event) => (
                  <div
                    key={event.id}
                    className="relative border-l-2 border-slate-200 pl-4 pb-1"
                  >
                    <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-blue-600" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {TIMELINE_EVENT_LABELS[event.eventType] || event.eventType}
                        </span>
                        {event.eventType === "STATUS_CHANGED" && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                            {event.previousStatus} → {event.newStatus}
                          </span>
                        )}
                        {event.targetTechnician && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700">
                            {event.targetTechnician.name}
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.note && (
                      <p className="mt-1 text-xs text-slate-700">{event.note}</p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      By {event.actor?.name || "System"} ({event.actor?.role})
                    </p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddNote}
                className="border-t border-slate-100 pt-4 space-y-2.5"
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

        {/* Right column: Technician Assignments */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assigned Technicians</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {record.assignedTechnicians?.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {record.assignedTechnicians.map((tech) => (
                    <li
                      key={tech.id}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{tech.name}</p>
                        <p className="text-xs text-slate-500">{tech.email}</p>
                      </div>
                      {isFleetManager && record.status !== "COMPLETED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUnassignTarget(tech)}
                          title="Remove technician"
                        >
                          <UserMinus className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No technicians assigned yet.</p>
              )}

              {isFleetManager && record.status !== "COMPLETED" && (
                <form
                  onSubmit={handleAssignTechnician}
                  className="border-t border-slate-100 pt-4 space-y-2.5"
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
                        {t.name} ({t.email})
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
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Book Service Modal */}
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
          <InputField
            id="book-date"
            label="Scheduled Date"
            type="date"
            value={bookDate}
            onChange={(e) => setBookDate(e.target.value)}
            required
          />

          {record.assignedTechnicians?.length === 0 && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">
                Assign Technician(s) <span className="text-rose-600">*</span>
              </p>
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                {allTechnicians.map((tech) => (
                  <label
                    key={tech.id}
                    className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer"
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
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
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

      {/* Start Service Confirmation */}
      <ConfirmDialog
        isOpen={inServiceConfirmOpen}
        onClose={() => setInServiceConfirmOpen(false)}
        onConfirm={handleMoveToInService}
        loading={transitioning}
        title="Start Service?"
        message="Move this booked record into In Service status? This action will be recorded in the audit timeline."
        confirmLabel="Move to In Service"
      />

      {/* Complete Service Modal */}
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
          <InputField
            id="complete-date"
            label="Service Completion Date"
            type="date"
            value={completeDate}
            onChange={(e) => setCompleteDate(e.target.value)}
            required
          />
          <InputField
            id="complete-odo"
            label="Odometer Reading at Completion (mi)"
            type="number"
            min={record.vehicle?.currentOdometer ?? 0}
            value={completeOdometer}
            onChange={(e) => setCompleteOdometer(e.target.value)}
            hint={`Must be >= current vehicle odometer (${formatMiles(record.vehicle?.currentOdometer)})`}
            required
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

      {/* Unassign Confirmation */}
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
