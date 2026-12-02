import { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { InputField, SelectField, TextareaField } from "../ui/FormField";
import { DatePickerField } from "../ui/DatePickerField";
import { vehicleService } from "../../services/vehicleService";
import { authService } from "../../services/authService";
import { serviceRecordService } from "../../services/serviceRecordService";
import { extractErrorMessage } from "../../services/api";

export function CreateServiceModal({ isOpen, onClose, onCreated }) {
  const [vehicles, setVehicles] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [vehicleId, setVehicleId] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [selectedTechIds, setSelectedTechIds] = useState([]);
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    Promise.all([
      vehicleService.list({ archived: "false", limit: 100 }),
      authService.listUsers({ role: "TECHNICIAN" }),
    ])
      .then(([vehRes, techList]) => {
        setVehicles(vehRes.vehicles);
        setTechnicians(techList);
        if (vehRes.vehicles.length > 0) {
          setVehicleId((prev) => prev || vehRes.vehicles[0].id);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  function toggleTechnician(id) {
    setSelectedTechIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        vehicleId,
        description: description.trim(),
        ...(scheduledDate ? { scheduledDate: new Date(scheduledDate).toISOString() } : {}),
        ...(selectedTechIds.length > 0 ? { technicianIds: selectedTechIds } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      };
      const created = await serviceRecordService.create(payload);
      setDescription("");
      setScheduledDate("");
      setSelectedTechIds([]);
      setNote("");
      onCreated?.(created);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to create service record"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Service Record"
      description="Create a maintenance record for an active vehicle. Optionally select technicians and a scheduled date to book immediately."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-service-form" loading={submitting}>
            Create Service Record
          </Button>
        </>
      }
    >
      <form id="create-service-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <SelectField
          id="create-service-vehicle"
          label="Vehicle"
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
          required
        >
          <option value="" disabled>
            Select an active vehicle...
          </option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.registrationNumber} — {v.make} {v.model} ({v.currentOdometer.toLocaleString()} mi)
            </option>
          ))}
        </SelectField>

        <TextareaField
          id="create-service-desc"
          label="Work Description"
          placeholder="Describe maintenance or repair work..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DatePickerField
            id="create-service-date"
            label="Scheduled Date (optional)"
            value={scheduledDate}
            onChange={setScheduledDate}
            hint="If provided, select at least one technician to book immediately."
          />
          <InputField
            id="create-service-note"
            label="Initial Timeline Note (optional)"
            placeholder="Reason or inspection note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Assign Technicians (optional)
          </p>
          <div className="grid grid-cols-1 gap-2 rounded-lg border border-stone-200 bg-stone-50/70 p-3 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-950">
            {technicians.map((tech) => (
              <label
                key={tech.id}
                className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedTechIds.includes(tech.id)}
                  onChange={() => toggleTechnician(tech.id)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#13342e] dark:border-zinc-700 dark:accent-white"
                />
                <span>
                  {tech.name}{" "}
                  <span className="font-normal text-zinc-500 dark:text-zinc-400">
                    ({tech.email})
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
