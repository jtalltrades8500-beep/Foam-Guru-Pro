import { createFileRoute, Link } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buildReminders, type Reminder, type ReminderSeverity } from "@/lib/reminders";
import { Bell, Briefcase, Wrench, Package, AlertTriangle, Users, Clock, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reminders")({
  head: () => ({ meta: [{ title: "Reminders — Foam Guru" }] }),
  component: RemindersPage,
});

const KIND_ICON = {
  upcoming_job: Briefcase,
  equipment_service: Wrench,
  material_low: Package,
  material_stale: Clock,
  job_attention: AlertTriangle,
  crew_inactive: Users,
  apprentice_day: GraduationCap,
  apprentice_stalled: AlertTriangle,
  apprentice_check: GraduationCap,
  apprentice_retention: GraduationCap,
} as const;

const SEV_STYLE: Record<ReminderSeverity, { chip: string; dot: string; label: string }> = {
  critical: { chip: "bg-destructive/15 text-destructive border-destructive/40", dot: "bg-destructive", label: "Critical" },
  warn: { chip: "bg-caution/15 text-caution border-caution/40", dot: "bg-caution", label: "Warning" },
  info: { chip: "bg-primary/10 text-primary border-primary/30", dot: "bg-primary", label: "Info" },
};

function RemindersPage() {
  const { state } = useStore();
  const reminders = buildReminders({
    jobs: state.jobs,
    equipment: state.equipment,
    materials: state.materials,
    products: state.products,
    customers: state.customers,
    crew: state.crew,
    employees: state.employees,
    apprenticeProgress: state.apprenticeProgress,
  });

  const groups: Array<{ key: string; label: string; items: Reminder[] }> = [
    { key: "job", label: "Upcoming Jobs", items: reminders.filter((r) => r.kind === "upcoming_job" || r.kind === "job_attention") },
    { key: "eq", label: "Equipment Maintenance", items: reminders.filter((r) => r.kind === "equipment_service") },
    { key: "mat", label: "Materials", items: reminders.filter((r) => r.kind === "material_low" || r.kind === "material_stale") },
    { key: "ap", label: "Apprenticeship", items: reminders.filter((r) => r.kind.startsWith("apprentice")) },
    { key: "crew", label: "Crew", items: reminders.filter((r) => r.kind === "crew_inactive") },
  ];

  const counts = {
    critical: reminders.filter((r) => r.severity === "critical").length,
    warn: reminders.filter((r) => r.severity === "warn").length,
    info: reminders.filter((r) => r.severity === "info").length,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reminders"
        subtitle="Upcoming jobs, equipment service, and materials that need attention."
        actions={
          <div className="flex gap-1.5">
            <Badge variant="outline" className={SEV_STYLE.critical.chip}>{counts.critical} critical</Badge>
            <Badge variant="outline" className={SEV_STYLE.warn.chip}>{counts.warn} warn</Badge>
            <Badge variant="outline" className={SEV_STYLE.info.chip}>{counts.info} info</Badge>
          </div>
        }
      />

      {reminders.length === 0 && (
        <Card className="p-8 text-center border-border/50">
          <Bell className="h-8 w-8 mx-auto text-muted-foreground/60" />
          <div className="mt-3 font-bold">All clear</div>
          <div className="text-xs text-muted-foreground">No upcoming jobs or maintenance in the next 7 days.</div>
        </Card>
      )}

      {groups.filter((g) => g.items.length > 0).map((g) => (
        <div key={g.key} className="space-y-2">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
            {g.label} · {g.items.length}
          </div>
          <div className="grid gap-2">
            {g.items.map((r) => <ReminderRow key={r.id} r={r} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReminderRow({ r }: { r: Reminder }) {
  const Icon = KIND_ICON[r.kind];
  const sev = SEV_STYLE[r.severity];
  const body = (
    <Card className="p-3 border-border/50 hover:border-primary/40 transition-colors">
      <div className="flex items-start gap-3">
        <div className={cn("mt-0.5 h-8 w-8 rounded-lg grid place-items-center shrink-0", sev.chip)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="font-bold text-sm truncate">{r.title}</div>
            <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", sev.dot)} />
          </div>
          <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.detail}</div>
          {r.dueAt && (
            <div className="text-[10px] text-muted-foreground/80 mt-1">
              {new Date(r.dueAt).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </div>
          )}
        </div>
        {r.meta && (
          <Badge variant="outline" className={cn("text-[10px] font-bold shrink-0", sev.chip)}>{r.meta}</Badge>
        )}
      </div>
    </Card>
  );
  return r.href ? <Link to={r.href}>{body}</Link> : body;
}
