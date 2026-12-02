import { Badge } from "../ui/Badge";
import { SERVICE_STATUS_CONFIG, ROLE_LABELS } from "../../utils/formatters";

export function StatusBadge({ status, isOverdue = false }) {
  const config = SERVICE_STATUS_CONFIG[status] || { label: status, variant: "slate" };
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge variant={config.variant} dot>
        {config.label}
      </Badge>
      {isOverdue && (
        <Badge variant="rose" dot>
          Overdue
        </Badge>
      )}
    </span>
  );
}

export function RoleBadge({ role }) {
  return (
    <Badge variant="slate">
      {ROLE_LABELS[role] || role}
    </Badge>
  );
}
