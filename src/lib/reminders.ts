// Derives reminders from store state: upcoming jobs, equipment maintenance,
// low-stock materials, and inactive crew who still hold certifications.
import type { Job, Equipment, MaterialLot, FoamProduct, Customer, CrewMember, Estimate } from "@/lib/seed";

export type ReminderSeverity = "info" | "warn" | "critical";
export type ReminderKind = "upcoming_job" | "equipment_service" | "material_low" | "material_stale" | "job_attention" | "crew_inactive" | "estimate_followup";

export type Reminder = {
  id: string;
  kind: ReminderKind;
  severity: ReminderSeverity;
  title: string;
  detail: string;
  dueAt?: string; // ISO
  href?: string;
  meta?: string; // right-hand chip text
};

const MS_DAY = 86_400_000;

export function buildReminders(input: {
  jobs: Job[];
  equipment: Equipment[];
  materials: MaterialLot[];
  products: FoamProduct[];
  customers: Customer[];
  crew: CrewMember[];
  estimates?: Estimate[];
  notifications?: { lowMaterial: boolean; estimateFollowup: boolean };
  now?: Date;
}): Reminder[] {
  const now = input.now ?? new Date();
  const t = now.getTime();
  const out: Reminder[] = [];

  // Upcoming jobs (next 7 days)
  for (const j of input.jobs) {
    if (j.status !== "scheduled") continue;
    const when = new Date(j.scheduledFor).getTime();
    const days = Math.round((when - t) / MS_DAY);
    if (days < -1 || days > 7) continue;
    const c = input.customers.find((c) => c.id === j.customerId);
    const sev: ReminderSeverity = days <= 0 ? "critical" : days <= 1 ? "warn" : "info";
    out.push({
      id: `job-${j.id}`,
      kind: "upcoming_job",
      severity: sev,
      title: `${j.code} · ${c?.name ?? "Customer"}`,
      detail: j.scope,
      dueAt: j.scheduledFor,
      href: `/jobs/${j.id}`,
      meta: days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `${days}d`,
    });
  }

  // Jobs flagged needs_attention
  for (const j of input.jobs) {
    if (j.status !== "needs_attention") continue;
    const c = input.customers.find((c) => c.id === j.customerId);
    out.push({
      id: `attn-${j.id}`,
      kind: "job_attention",
      severity: "critical",
      title: `Callback: ${j.code}`,
      detail: `${c?.name ?? ""} — ${j.notes ?? j.scope}`,
      href: `/jobs/${j.id}`,
      meta: "Attention",
    });
  }

  // Equipment maintenance
  for (const e of input.equipment) {
    const hoursLeft = e.nextServiceHours - e.runtimeHours;
    if (e.status === "needs_repair") {
      out.push({
        id: `eq-${e.id}`,
        kind: "equipment_service",
        severity: "critical",
        title: `${e.name} — repair`,
        detail: e.issues[0] ?? "Flagged for repair",
        href: `/materials`,
        meta: "Repair",
      });
    } else if (e.status === "service_due" || hoursLeft <= 25) {
      out.push({
        id: `eq-${e.id}`,
        kind: "equipment_service",
        severity: hoursLeft <= 0 ? "critical" : "warn",
        title: `${e.name} — service due`,
        detail: `${e.runtimeHours}h run / next service ${e.nextServiceHours}h${e.issues[0] ? ` · ${e.issues[0]}` : ""}`,
        href: `/materials`,
        meta: hoursLeft <= 0 ? "Overdue" : `${hoursLeft}h left`,
      });
    }
  }

  // Low materials
  for (const m of input.materials) {
    if (input.notifications?.lowMaterial === false) break;
    if (m.gallonsRemaining > m.reorderLevel) continue;
    const p = input.products.find((p) => p.id === m.productId);
    out.push({
      id: `mat-${m.id}`,
      kind: "material_low",
      severity: m.gallonsRemaining <= m.reorderLevel / 2 ? "critical" : "warn",
      title: `Reorder: ${p?.name ?? m.lotNumber}`,
      detail: `Lot ${m.lotNumber} — ${m.gallonsRemaining} of ${m.gallonsTotal} gal left (reorder ≤ ${m.reorderLevel})`,
      href: `/materials`,
      meta: `${m.gallonsRemaining} gal`,
    });
  }

  if (input.notifications?.estimateFollowup !== false) {
    for (const estimate of input.estimates ?? []) {
      if (estimate.status !== "sent" && estimate.status !== "viewed") continue;
      const age = Math.floor((t - new Date(estimate.createdAt).getTime()) / MS_DAY);
      if (age < 3) continue;
      const customer = input.customers.find((c) => c.id === estimate.customerId);
      out.push({
        id: `estimate-${estimate.id}`,
        kind: "estimate_followup",
        severity: age >= 7 ? "warn" : "info",
        title: `Follow up: ${estimate.code}`,
        detail: `${customer?.name ?? "Customer"} — estimate has been ${estimate.status} for ${age} days.`,
        href: "/estimates",
        meta: `${age}d`,
      });
    }
  }

  // Opened >21d material (freshness check)
  for (const m of input.materials) {
    if (!m.opened) continue;
    const days = Math.floor((t - new Date(m.opened).getTime()) / MS_DAY);
    if (days < 21) continue;
    const p = input.products.find((p) => p.id === m.productId);
    out.push({
      id: `mat-stale-${m.id}`,
      kind: "material_stale",
      severity: days >= 30 ? "warn" : "info",
      title: `Freshness check: ${p?.name ?? m.lotNumber}`,
      detail: `Lot ${m.lotNumber} opened ${days}d ago — verify reactivity before spray.`,
      href: `/materials`,
      meta: `${days}d open`,
    });
  }

  // Inactive crew still on roster
  for (const c of input.crew) {
    if (c.active) continue;
    out.push({
      id: `crew-${c.id}`,
      kind: "crew_inactive",
      severity: "info",
      title: `${c.name} inactive`,
      detail: `${c.role} — verify certifications & availability before next scheduling.`,
      href: `/crew`,
      meta: "Roster",
    });
  }

  // Sort: critical → warn → info, then by dueAt ascending
  const rank = { critical: 0, warn: 1, info: 2 } as const;
  return out.sort((a, b) => {
    if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
    const ad = a.dueAt ? new Date(a.dueAt).getTime() : Infinity;
    const bd = b.dueAt ? new Date(b.dueAt).getTime() : Infinity;
    return ad - bd;
  });
}
