import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const map: Record<string, string> = {
    scheduled: "bg-secondary/15 text-secondary border-secondary/30",
    in_progress: "bg-primary/15 text-primary border-primary/30",
    completed: "bg-muted text-muted-foreground border-border",
    needs_attention: "bg-danger/15 text-danger border-danger/30",
    READY: "bg-ready/15 text-ready border-ready/40",
    CAUTION: "bg-caution/15 text-caution border-caution/40",
    DO_NOT_SPRAY: "bg-danger/15 text-danger border-danger/40",
    draft: "bg-muted text-muted-foreground border-border",
    sent: "bg-secondary/15 text-secondary border-secondary/30",
    viewed: "bg-info/15 text-info border-info/30",
    approved: "bg-ready/15 text-ready border-ready/40",
    declined: "bg-danger/15 text-danger border-danger/30",
    ok: "bg-ready/15 text-ready border-ready/40",
    service_due: "bg-caution/15 text-caution border-caution/40",
    needs_repair: "bg-danger/15 text-danger border-danger/40",
  };
  const label = status.replace(/_/g, " ");
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold", map[status] || "bg-muted text-muted-foreground border-border", className)}>
      {label}
    </span>
  );
}
