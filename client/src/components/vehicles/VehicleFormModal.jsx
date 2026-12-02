import { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { InputField } from "../ui/FormField";
import { DatePickerField } from "../ui/DatePickerField";
import { vehicleService } from "../../services/vehicleService";
import { extractErrorMessage } from "../../services/api";
import { toDateInputValue } from "../../utils/formatters";

const EMPTY_FORM = {
  registrationNumber: "",
  make: "",
  model: "",
  year: "",
  vehicleType: "",
  ownerName: "",
  hubLocation: "",
  currentOdometer: "",
  dateIntervalDays: "90",
  mileageInterval: "10000",
  gracePeriodDays: "7",
  lastServiceDate: "",
  lastServiceOdometer: "",
};

export function VehicleFormModal({ isOpen, onClose, vehicle = null, onSaved }) {
  const isEditing = Boolean(vehicle);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (vehicle) {
      setForm({
        registrationNumber: vehicle.registrationNumber || "",
        make: vehicle.make || "",
        model: vehicle.model || "",
        year: vehicle.year ? String(vehicle.year) : "",
        vehicleType: vehicle.vehicleType || "",
        ownerName: vehicle.ownerName || "",
        hubLocation: vehicle.hubLocation || "",
        currentOdometer: String(vehicle.currentOdometer ?? ""),
        dateIntervalDays: String(vehicle.dateIntervalDays ?? "90"),
        mileageInterval: String(vehicle.mileageInterval ?? "10000"),
        gracePeriodDays: String(vehicle.gracePeriodDays ?? "7"),
        lastServiceDate: toDateInputValue(vehicle.lastServiceDate),
        lastServiceOdometer:
          vehicle.lastServiceOdometer !== null && vehicle.lastServiceOdometer !== undefined
            ? String(vehicle.lastServiceOdometer)
            : "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isOpen, vehicle]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const reg = form.registrationNumber.trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^[A-Z0-9][A-Z0-9 -]{2,23}$/.test(reg) || !/(?=.*[A-Z])(?=.*\d)/.test(reg)) {
      setError("Registration number must include letters and digits (e.g. MH12 AB 4821).");
      return;
    }

    const currentOdo = Number(form.currentOdometer);
    const lastOdo = form.lastServiceOdometer !== "" ? Number(form.lastServiceOdometer) : null;
    if (lastOdo !== null && lastOdo > currentOdo) {
      setError("Last completed service odometer cannot exceed current odometer.");
      return;
    }

    const maxYear = new Date().getFullYear() + 1;
    if (form.year && (Number(form.year) < 1980 || Number(form.year) > maxYear)) {
      setError(`Model year must be between 1980 and ${maxYear}.`);
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        registrationNumber: reg,
        make: form.make.trim(),
        model: form.model.trim(),
        year: form.year ? Number(form.year) : null,
        vehicleType: form.vehicleType.trim() || null,
        ownerName: form.ownerName.trim() || null,
        hubLocation: form.hubLocation.trim() || null,
        currentOdometer: Number(form.currentOdometer),
        dateIntervalDays: Number(form.dateIntervalDays),
        mileageInterval: Number(form.mileageInterval),
        gracePeriodDays: Number(form.gracePeriodDays || 7),
        lastServiceDate: form.lastServiceDate ? new Date(form.lastServiceDate).toISOString() : null,
        lastServiceOdometer:
          form.lastServiceOdometer !== "" ? Number(form.lastServiceOdometer) : null,
      };

      const saved = isEditing
        ? await vehicleService.update(vehicle.id, payload)
        : await vehicleService.create(payload);

      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save vehicle"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Vehicle (${vehicle.registrationNumber})` : "Add Vehicle"}
      description={
        isEditing
          ? "Update vehicle details, odometer reading, or maintenance intervals."
          : "Register a new fleet vehicle with date and mileage service intervals."
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="vehicle-form" loading={submitting}>
            {isEditing ? "Save Changes" : "Create Vehicle"}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            id="regNumber"
            label="Registration Number"
            placeholder="MH12 AB 4821"
            value={form.registrationNumber}
            onChange={(e) => updateField("registrationNumber", e.target.value)}
            required
          />
          <InputField
            id="year"
            label="Model Year"
            type="number"
            min={1900}
            max={2100}
            placeholder="2023"
            value={form.year}
            onChange={(e) => updateField("year", e.target.value)}
          />
          <InputField
            id="make"
            label="Make"
            placeholder="Tata"
            value={form.make}
            onChange={(e) => updateField("make", e.target.value)}
            required
          />
          <InputField
            id="model"
            label="Model"
            placeholder="Ace Gold CX"
            value={form.model}
            onChange={(e) => updateField("model", e.target.value)}
            required
          />
          <InputField
            id="vehicleType"
            label="Vehicle Type"
            placeholder="Mini Cargo Truck"
            value={form.vehicleType}
            onChange={(e) => updateField("vehicleType", e.target.value)}
          />
          <InputField
            id="ownerName"
            label="Owner / Fleet Operator"
            placeholder="Sahyadri Express Freight Pvt. Ltd."
            value={form.ownerName}
            onChange={(e) => updateField("ownerName", e.target.value)}
          />
          <InputField
            id="hubLocation"
            label="Hub Location"
            placeholder="Pune, MH"
            value={form.hubLocation}
            onChange={(e) => updateField("hubLocation", e.target.value)}
          />
          <InputField
            id="currentOdometer"
            label="Current Odometer (km)"
            type="number"
            min={isEditing ? vehicle.currentOdometer : 0}
            value={form.currentOdometer}
            onChange={(e) => updateField("currentOdometer", e.target.value)}
            hint={
              isEditing
                ? `Must be >= current reading (${vehicle.currentOdometer.toLocaleString("en-IN")} km)`
                : "Total kilometres recorded on vehicle"
            }
            required
          />
          <InputField
            id="gracePeriodDays"
            label="Overdue Grace Period (days)"
            type="number"
            min={0}
            value={form.gracePeriodDays}
            onChange={(e) => updateField("gracePeriodDays", e.target.value)}
            required
          />
          <InputField
            id="dateIntervalDays"
            label="Date Interval (days)"
            type="number"
            min={1}
            value={form.dateIntervalDays}
            onChange={(e) => updateField("dateIntervalDays", e.target.value)}
            required
          />
          <InputField
            id="mileageInterval"
            label="Distance Interval (km)"
            type="number"
            min={1}
            value={form.mileageInterval}
            onChange={(e) => updateField("mileageInterval", e.target.value)}
            required
          />
          <DatePickerField
            id="lastServiceDate"
            label="Last Completed Service Date"
            value={form.lastServiceDate}
            onChange={(val) => updateField("lastServiceDate", val)}
            hint="Leave blank to start interval from today"
          />
          <InputField
            id="lastServiceOdometer"
            label="Last Completed Service Odometer (km)"
            type="number"
            min={0}
            value={form.lastServiceOdometer}
            onChange={(e) => updateField("lastServiceOdometer", e.target.value)}
            hint="Leave blank to start from current odometer"
          />
        </div>
      </form>
    </Modal>
  );
}
