import { IncidentUrgency, IncidentWorkflowStatus } from "@prisma/client";
export function UrgencyBadge({ urgency }: { urgency: IncidentUrgency }) {
  const cls = urgency === "EMERGENCY" ? "bg-red-100 text-red-700" : urgency === "HIGH" ? "bg-amber-100 text-amber-700" : urgency === "MEDIUM" ? "bg-blue-100 text-blue-700" : "bg-foreground/10 text-foreground/65";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{urgency}</span>;
}
export function StatusBadge({ status }: { status: IncidentWorkflowStatus }) {
  const cls = status === "RESOLVED" || status === "CLOSED" ? "bg-primary/10 text-primary" : status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-muted text-foreground";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{status}</span>;
}