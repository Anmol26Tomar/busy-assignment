export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatMiles(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return `${Number(value).toLocaleString("en-IN")} km`;
}

export function formatInr(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function toDateInputValue(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export const SERVICE_STATUS_CONFIG = {
  DUE: {
    label: "Due",
    variant: "amber",
  },
  BOOKED: {
    label: "Booked",
    variant: "blue",
  },
  IN_SERVICE: {
    label: "In Service",
    variant: "indigo",
  },
  COMPLETED: {
    label: "Completed",
    variant: "emerald",
  },
  OVERDUE: {
    label: "Overdue",
    variant: "rose",
  },
};

export const ROLE_LABELS = {
  FLEET_MANAGER: "Fleet Manager",
  TECHNICIAN: "Technician",
};

export const TIMELINE_EVENT_LABELS = {
  RECORD_CREATED: "Service record created",
  STATUS_CHANGED: "Status changed",
  TECHNICIAN_ASSIGNED: "Technician assigned",
  TECHNICIAN_UNASSIGNED: "Technician unassigned",
  NOTE_ADDED: "Note added",
  DESCRIPTION_UPDATED: "Description updated",
  SCHEDULE_UPDATED: "Scheduled date updated",
};
