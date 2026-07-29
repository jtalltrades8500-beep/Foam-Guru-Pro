import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { fmtMoney } from "@/lib/calc";
import type { Job } from "@/lib/seed";
import { cn } from "@/lib/utils";
import {
  ChevronLeft, ChevronRight, MapPin, Users, Package, Droplets, Thermometer,
  Ruler, Wallet, ClipboardList, ArrowRight, CalendarDays,
} from "lucide-react";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Job Calendar — Foam Guru" },
      { name: "description", content: "Month-view spray foam job calendar. Tap a day to see chemicals, crew, and readiness for every job." },
    ],
  }),
  component: CalendarPage,
});

const STATUS_TONE: Record<Job["status"], string> = {
  scheduled: "bg-secondary/25 text-secondary border-secondary/40",
  in_progress: "bg-primary/25 text-primary border-primary/40",
  completed: "bg-ready/20 text-ready border-ready/40",
  needs_attention: "bg-danger/20 text-danger border-danger/40",
};

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function CalendarPage() {
  const { state } = useStore();
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<Date | null>(today);

  const jobsByDay = useMemo(() => {
    const map = new Map<string, Job[]>();
    for (const j of state.jobs) {
      const d = new Date(j.scheduledFor);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const arr = map.get(key) ?? [];
      arr.push(j);
      map.set(key, arr);
    }
    return map;
  }, [state.jobs]);

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const firstDow = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
  while (cells.length % 7 !== 0) cells.push(null);

  function shift(delta: number) {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  }

  const selectedKey = selected ? `${selected.getFullYear()}-${selected.getMonth()}-${selected.getDate()}` : "";
  const selectedJobs = selected ? jobsByDay.get(selectedKey) ?? [] : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Job Calendar"
        subtitle="Tap any day to see every job, its chemicals, crew, and site details."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => shift(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today); }}>
              <CalendarDays className="h-4 w-4" /> Today
            </Button>
            <Button variant="outline" size="sm" onClick={() => shift(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        }
      />

      <Card className="p-4 md:p-5 border-border/50">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{monthLabel}</h2>
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-secondary" />Scheduled</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" />In progress</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-ready" />Done</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-danger" />Attn</span>
          </div>
        </div>

        <div className="grid grid-cols-7 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/60">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2 text-center">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-px bg-border/40">
          {cells.map((cell, i) => {
            if (!cell) return <div key={i} className="min-h-20 md:min-h-28 bg-background/40" />;
            const key = `${cell.getFullYear()}-${cell.getMonth()}-${cell.getDate()}`;
            const jobs = jobsByDay.get(key) ?? [];
            const isToday = sameDay(cell, today);
            const isSelected = selected && sameDay(cell, selected);
            return (
              <button
                key={i}
                onClick={() => setSelected(cell)}
                className={cn(
                  "min-h-20 md:min-h-28 bg-background/60 p-1.5 md:p-2 text-left flex flex-col gap-1 transition-colors hover:bg-accent/40",
                  isSelected && "ring-2 ring-primary bg-primary/5",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn(
                    "text-xs font-bold grid place-items-center h-6 w-6 rounded-full",
                    isToday ? "bg-primary text-primary-foreground" : "text-foreground",
                  )}>
                    {cell.getDate()}
                  </span>
                  {jobs.length > 0 && (
                    <span className="text-[10px] text-muted-foreground">{jobs.length}</span>
                  )}
                </div>
                <div className="flex flex-col gap-0.5 overflow-hidden">
                  {jobs.slice(0, 2).map((j) => (
                    <span key={j.id} className={cn(
                      "text-[9px] md:text-[10px] px-1.5 py-0.5 rounded border truncate",
                      STATUS_TONE[j.status],
                    )}>
                      {j.code}
                    </span>
                  ))}
                  {jobs.length > 2 && (
                    <span className="text-[9px] text-muted-foreground">+{jobs.length - 2} more</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Sheet open={!!selected && selectedJobs.length > 0} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {selected?.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
            </SheetTitle>
            <SheetDescription>
              {selectedJobs.length} job{selectedJobs.length === 1 ? "" : "s"} scheduled — everything the crew needs.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-5 space-y-4">
            {selectedJobs.map((j) => (
              <DaySheetCard key={j.id} job={j} />
            ))}
          </div>
        </SheetContent>
      </Sheet>

      {selected && selectedJobs.length === 0 && (
        <Card className="p-6 border-dashed border-border/60 text-center text-sm text-muted-foreground">
          No jobs on {selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}.
        </Card>
      )}
    </div>
  );
}

function DaySheetCard({ job }: { job: Job }) {
  const { state } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const customer = state.customers.find((c) => c.id === job.customerId);
  const product = state.products.find((p) => p.id === job.productId);
  const crew = state.crew.filter((c) => job.crewIds.includes(c.id));
  const sets = product ? job.targetBoardFeet / product.theoreticalBfPerSet : 0;
  const gallonsPerSide = sets * 55; // A and B each — a "set" is 55gal A + 55gal B
  const materialCost = product ? sets * product.costPerSet : 0;
  const time = new Date(job.scheduledFor).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <Card className="p-4 border-border/50 gradient-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black">{job.code}</span>
            <Badge variant="outline" className={cn("text-[10px] capitalize border", STATUS_TONE[job.status])}>
              {job.status.replace("_", " ")}
            </Badge>
          </div>
          <div className="text-sm font-semibold mt-0.5 truncate">{customer?.name ?? "—"}</div>
          <div className="text-xs text-muted-foreground">{time} · {job.scope}</div>
        </div>
        <Link to="/jobs/$jobId" params={{ jobId: job.id }}>
          <Button size="sm" variant="outline">Open <ArrowRight className="h-3 w-3" /></Button>
        </Link>
      </div>

      <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
        <span>{job.address}, {job.city}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <Stat icon={Ruler} label="Board feet">{job.targetBoardFeet.toLocaleString()} bf</Stat>
        <Stat icon={Thermometer} label="Thickness">{job.targetThicknessIn}" {job.foamType === "closed-cell" ? "CC" : "OC"}</Stat>
        <Stat icon={Package} label="Product">{product?.name ?? "—"}</Stat>
        <Stat icon={Droplets} label="Chemicals">{sets.toFixed(2)} sets · ~{Math.round(gallonsPerSide)} gal A + {Math.round(gallonsPerSide)} gal B</Stat>
        {isOwner && <Stat icon={Wallet} label="Quoted">{fmtMoney(job.quotedPrice)}</Stat>}
        {isOwner && <Stat icon={ClipboardList} label="Est. material">{fmtMoney(materialCost)}</Stat>}
      </div>

      {product && (
        <div className="mt-3 rounded-md border border-border/50 bg-background/40 p-2.5 text-[11px] space-y-0.5">
          <div className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Spray windows</div>
          <div>Ambient: {product.ambientMinF}–{product.ambientMaxF}°F · Substrate ≥ {product.substrateMinF}°F</div>
          <div>Hose: {product.hoseTempF[0]}–{product.hoseTempF[1]}°F · Dew-point spread ≥ 5°F</div>
        </div>
      )}

      <div className="mt-3">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">
          <Users className="h-3 w-3" /> Crew
        </div>
        <div className="flex flex-wrap gap-1.5">
          {crew.length === 0 && <span className="text-xs text-muted-foreground">Unassigned</span>}
          {crew.map((c) => (
            <Badge key={c.id} variant="outline" className="text-[10px]">{c.name} · {c.role}</Badge>
          ))}
        </div>
      </div>

      {job.notes && (
        <div className="mt-3 text-xs bg-caution/10 border border-caution/30 rounded-md p-2 text-caution">
          {job.notes}
        </div>
      )}
    </Card>
  );
}

function Stat({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border/50 bg-background/40 p-2">
      <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="font-semibold mt-0.5">{children}</div>
    </div>
  );
}
