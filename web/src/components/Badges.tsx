import { PRIORITY_LABELS, statusLabel } from "../lib/labels";

function statusVariant(s: string): string {
  switch (s) {
    case "NEW":
      return "badge-solid-green";
    case "NEED_INFO":
    case "REFERRED":
      return "badge-burgundy";
    case "RESOLVED":
    case "CLOSED":
      return "badge-forest";
    default:
      return "badge-green";
  }
}

export function StatusBadge({ status, withLabel = true }: { status: string; withLabel?: boolean }) {
  return (
    <span className={`badge ${statusVariant(status)}`}>
      {withLabel ? statusLabel(status) : status}
    </span>
  );
}

function priorityVariant(p: string): string {
  switch (p) {
    case "P1":
      return "badge-solid-burgundy";
    case "P2":
      return "badge-burgundy";
    case "P3":
      return "badge-forest";
    default:
      return "badge-green";
  }
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority) return <span className="badge badge-forest">—</span>;
  return (
    <span className={`badge ${priorityVariant(priority)}`}>
      {priority} · {PRIORITY_LABELS[priority] ?? priority}
    </span>
  );
}
