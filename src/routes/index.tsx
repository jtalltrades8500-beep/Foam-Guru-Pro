import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { KpiCard } from "@/components/kpi-card";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { startOfWeek } from "@/lib/payroll";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/calc";
import {
  Briefcase, DollarSign, TrendingUp, Gauge, Package, AlertTriangle,
  Play, Plus, FileText, MessagesSquare, Clock, MapPin, Users, Timer,
} from "lucide-react";
import { InviteDialog } from "@/components/invite-dialog";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  CartesianGrid, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Foam Guru Pro - Spray Foam Operations Software" },
      { name: "description", content: "Run spray foam estimates, jobs, crews, material tracking, reporting, and field workflows from one operations dashboard." },
    ],
  }),
  component: Overview,
});

export function Overview() {
  const { state } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const today = state.jobs.filter((j) => sameDay(j.scheduledFor, new Date().toISOString()));
  const live = state.jobs.find((j) => j.status === "in_progress");
  const completed = state.jobs.filter((j) => j.status === "completed");
  const weekJobs = state.jobs.filter((j) => Math.abs(daysDiff(j.scheduledFor)) <= 7);
  const revenueCompleted = completed.reduce((s, j) => s + (j.quotedPrice || 0), 0);
  const jobsWithCost = completed.filter((j) => j.actualCost != null);
  const profitAfterRecordedCosts = jobsWithCost.reduce((s, j) => s + (j.quotedPrice - (j.actualCost ?? 0)), 0);
  const avgYield = completed.some((j) => j.yieldPct != null)
    ? completed.filter((j) => j.yieldPct != null).reduce((s, j) => s + (j.yieldPct ?? 0), 0) /
      completed.filter((j) => j.yieldPct != null).length
    : 0;
  const remainingGallons = state.materials.reduce((s, m) => s + m.gallonsRemaining, 0);
  const callbacks = state.jobs.filter((j) => j.status === "needs_attention").length;
  const lowMats = state.settings.notifications.lowMaterial ? state.materials.filter((m) => m.gallonsRemaining <= m.reorderLevel) : [];
  const serviceDue = state.equipment.filter((e) => e.status === "service_due");
  const followUps = state.settings.notifications.estimateFollowup
    ? state.estimates.filter((e) => (e.status === "sent" || e.status === "viewed") && daysDiff(e.createdAt) >= 3)
    : [];
  const twelveWeeksAgo = new Date();
  twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84);
  const revenueByWeek = new Map<string, { week: string; revenue: number; recordedCost: number }>();
  for (const job of completed) {
    const date = new Date(job.completedAt ?? job.scheduledFor);
    if (date < twelveWeeksAgo) continue;
    const bucket = startOfWeek(date);
    const key = bucket.toISOString().slice(0, 10);
    const row = revenueByWeek.get(key) ?? {
      week: bucket.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      revenue: 0,
      recordedCost: 0,
    };
    row.revenue += job.quotedPrice;
    row.recordedCost += job.actualCost ?? 0;
    revenueByWeek.set(key, row);
  }
  const revenueTrend = [...revenueByWeek.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const yieldByDay = new Map<string, { day: string; yield: number; count: number; target: number }>();
  const productionByDay = new Map<string, { day: string; boardFeet: number }>();
  for (const job of state.jobs) {
    const date = new Date(job.completedAt ?? job.scheduledFor);
    if (date < fourteenDaysAgo || date > new Date()) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const day = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const production = productionByDay.get(key) ?? { day, boardFeet: 0 };
    production.boardFeet += job.boardFeetInstalled ?? 0;
    productionByDay.set(key, production);
    if (job.status === "completed" && job.yieldPct != null) {
      const yieldRow = yieldByDay.get(key) ?? { day, yield: 0, count: 0, target: 95 };
      yieldRow.yield += job.yieldPct;
      yieldRow.count += 1;
      yieldByDay.set(key, yieldRow);
    }
  }
  const yieldTrend = [...yieldByDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => ({ ...row, yield: row.yield / row.count }));
  const productionTrend = [...productionByDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);

  const donutData = [
    { name: "Scheduled", value: state.jobs.filter((j) => j.status === "scheduled").length },
    { name: "In progress", value: state.jobs.filter((j) => j.status === "in_progress").length },
    { name: "Completed", value: completed.length },
    { name: "Attention", value: callbacks },
  ];
  const donutColors = ["var(--secondary)", "var(--primary)", "var(--muted-foreground)", "var(--danger)"];

  const [now, setNow] = useState<Date | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    setNow(new Date());
    const clock = window.setInterval(() => setNow(new Date()), 30_000);
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    return () => window.clearInterval(clock);
  }, []);
  const greeting = now ? greetingFor(now) : "Welcome";
  const dateStr = now ? now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "";

  const employee = email ? state.employees.find((e) => e.email?.toLowerCase() === email.toLowerCase()) : undefined;
  const firstName = employee?.name.split(" ")[0]
    ?? (email ? email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : (state.role === "owner" ? "Boss" : "Crew"));
  const isSuperAdmin = state.actualRole === "super_admin";
  const subtitleTitle = isSuperAdmin ? "Super Admin · Crew Lead Sprayer" : (state.actualRole === "owner" ? "Owner" : "Field Tech");
  const activeSession = live ? state.sessions.find((session) => session.jobId === live.id && !session.endedAt) : undefined;
  const liveMinutes = activeSession ? Math.max(0, Math.floor(((now?.getTime() ?? Date.now()) - new Date(activeSession.startedAt).getTime()) / 60_000)) : 0;
  const rotationRemaining = activeSession?.rotationStartedAt
    ? Math.max(0, 30 * 60 - Math.floor(((now?.getTime() ?? Date.now()) - new Date(activeSession.rotationStartedAt).getTime()) / 1000))
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle={`${subtitleTitle} · ${dateStr} · ${state.companyName}`}


        actions={
          <>
            {isOwner && <InviteDialog />}
            {isOwner && <Button asChild variant="outline" size="sm"><Link to="/estimates"><FileText className="h-4 w-4" /> New Estimate</Link></Button>}
            <Button asChild variant="outline" size="sm"><Link to="/jobs"><Plus className="h-4 w-4" /> New Job</Link></Button>
            <Button asChild size="sm" className="gradient-primary text-primary-foreground font-bold"><Link to="/field"><Play className="h-4 w-4" /> Start Field Session</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link to="/ai"><MessagesSquare className="h-4 w-4" /> Ask Foam Guru</Link></Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Jobs this week" value={String(weekJobs.length)} icon={Briefcase} tone="primary" hint={`${today.length} today`} />
        {isOwner && <KpiCard label="Revenue (completed)" value={fmtMoney(revenueCompleted)} icon={DollarSign} tone="secondary" />}
        {isOwner && <KpiCard label="Profit (jobs with costs)" value={fmtMoney(profitAfterRecordedCosts)} icon={TrendingUp} tone="primary" hint={`${jobsWithCost.length}/${completed.length} jobs have costs`} />}
        <KpiCard label="Avg yield" value={fmtPct(avgYield, 1)} icon={Gauge} tone="secondary" hint="vs 95% target" />
        <KpiCard label="Material remaining" value={`${fmtNum(remainingGallons)} gal`} icon={Package} tone="default" hint={`${lowMats.length} lot(s) low`} />
        <KpiCard label="Callbacks" value={String(callbacks)} icon={AlertTriangle} tone={callbacks > 0 ? "danger" : "default"} hint="Needs attention" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Live job */}
        <Card className="lg:col-span-1 gradient-hero border-primary/20 p-5 shadow-elev">
          <div className="flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-wider text-primary font-bold flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" /> Live job
            </div>
            <StatusBadge status="in_progress" />
          </div>
          {live ? (
            <>
              <div className="mt-3 text-lg font-bold">{live.code}</div>
              <div className="text-xs text-muted-foreground truncate">{live.address}</div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Metric label="Trigger time" value={activeSession ? `${liveMinutes} min` : "Not running"} />
                <Metric label="Gallons used" value={`${live.gallonsUsed ?? 0}`} />
                <Metric label="Board feet" value={fmtNum(live.boardFeetInstalled ?? 0)} />
                <Metric label="Yield" value={fmtPct(live.yieldPct ?? 0, 0)} tone="primary" />
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                  <span>Progress vs target</span>
                  <span>{Math.round(((live.boardFeetInstalled ?? 0) / Math.max(1, live.targetBoardFeet)) * 100)}%</span>
                </div>
                <Progress value={((live.boardFeetInstalled ?? 0) / Math.max(1, live.targetBoardFeet)) * 100} />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2"><Timer className="h-3.5 w-3.5 text-primary" /> Rotation: {rotationRemaining == null ? "Not running" : `${Math.floor(rotationRemaining / 60)}:${String(rotationRemaining % 60).padStart(2, "0")} remaining`}</div>
                <div className="text-muted-foreground">A/B Δ: <span className="text-caution font-semibold">{live.readinessCheck ? `${Math.abs(live.readinessCheck.aPsi - live.readinessCheck.bPsi)} psi` : "Not recorded"}</span></div>
              </div>
              <Button asChild size="sm" className="w-full mt-4 gradient-primary text-primary-foreground font-bold">
                <Link to="/field">Open live session</Link>
              </Button>
            </>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">No live session running. Head to Field to start.</div>
          )}
        </Card>

        {/* Today schedule */}
        <Card className="lg:col-span-2 border-border/50 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold">Today's schedule</h3>
              <p className="text-xs text-muted-foreground">{today.length} job{today.length !== 1 ? "s" : ""} on the board</p>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/jobs">View all</Link></Button>
          </div>
          <div className="space-y-2">
            {today.length === 0 && <div className="text-sm text-muted-foreground">Nothing scheduled today.</div>}
            {today.map((j) => {
              const customer = state.customers.find((c) => c.id === j.customerId);
              const crewNames = j.crewIds.map((id) => state.crew.find((c) => c.id === id)?.name).filter(Boolean);
              return (
                <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }} className="block">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-2 hover:bg-accent/50 transition-colors border border-border/50">
                    <div className="grid place-items-center h-10 w-10 rounded-lg bg-primary/10 text-primary text-xs font-bold shrink-0">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="font-semibold text-sm truncate">{j.code} · {customer?.name}</div>
                        <StatusBadge status={j.status} />
                      </div>
                      <div className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 shrink-0" />{j.address}, {j.city}
                      </div>
                      <div className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                        <Users className="h-3 w-3 shrink-0" />{crewNames.join(", ") || "Unassigned"}
                      </div>
                    </div>
                    {isOwner && (
                      <div className="text-right shrink-0">
                        <div className="text-xs text-muted-foreground">Quoted</div>
                        <div className="font-bold text-sm">{fmtMoney(j.quotedPrice)}</div>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {isOwner ? (
          <Card className="lg:col-span-2 p-5 border-border/50">
            <h3 className="font-bold mb-1">Revenue & profit</h3>
            <p className="text-xs text-muted-foreground mb-4">Last 12 weeks · costs reflect entered actuals</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueTrend}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--secondary)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="var(--secondary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="prof" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                  <XAxis dataKey="week" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `$${v / 1000}k`} />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(v: number) => fmtMoney(v)} />
                  <Area dataKey="revenue" stroke="var(--secondary)" fill="url(#rev)" strokeWidth={2} />
                  <Area dataKey="recordedCost" name="Recorded cost" stroke="var(--primary)" fill="url(#prof)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ) : (
          <Card className="lg:col-span-2 p-5 border-border/50">
            <h3 className="font-bold mb-1">Production output</h3>
            <p className="text-xs text-muted-foreground mb-4">Board feet installed · last 14 days</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={productionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                  <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Line dataKey="boardFeet" name="Board feet" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-1">Job mix</h3>
          <p className="text-xs text-muted-foreground mb-4">All jobs by status</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donutData} innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                  {donutData.map((_, i) => <Cell key={i} fill={donutColors[i]} />)}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5 border-border/50">
          <h3 className="font-bold mb-1">Yield trend</h3>
          <p className="text-xs text-muted-foreground mb-4">Actual vs 95% target · last 14 days</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yieldTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis domain={[75, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Line dataKey="target" stroke="var(--muted-foreground)" strokeDasharray="4 4" dot={false} />
                <Line dataKey="yield" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-3">Alerts</h3>
          <div className="space-y-2 text-sm">
            {lowMats.map((m) => {
              const p = state.products.find((p) => p.id === m.productId);
              return (
                <AlertRow key={m.id} tone="caution" title={`Low material · ${p?.name}`} detail={`${m.gallonsRemaining} gal remaining (reorder at ${m.reorderLevel})`} />
              );
            })}
            {serviceDue.map((e) => (
              <AlertRow key={e.id} tone="caution" title={`Service due · ${e.name}`} detail={`${e.runtimeHours}h runtime · target ${e.nextServiceHours}h`} />
            ))}
            {callbacks > 0 && (
              <AlertRow tone="danger" title={`${callbacks} job need attention`} detail="Follow up with customer today" />
            )}
            {followUps.length > 0 && (
              <AlertRow tone="info" title={`${followUps.length} estimate follow-ups`} detail="Sent or viewed — reach out" />
            )}
            {lowMats.length === 0 && serviceDue.length === 0 && callbacks === 0 && followUps.length === 0 && (
              <div className="text-sm text-muted-foreground">All clear.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "primary" }) {
  return (
    <div className="rounded-lg bg-background/40 p-2.5 border border-border/50">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-base font-bold mt-0.5 ${tone === "primary" ? "text-primary" : ""}`}>{value}</div>
    </div>
  );
}

function AlertRow({ tone, title, detail }: { tone: "caution" | "danger" | "info"; title: string; detail: string }) {
  const cls = tone === "danger" ? "border-danger/30 bg-danger/5 text-danger" : tone === "info" ? "border-secondary/30 bg-secondary/5 text-secondary" : "border-caution/30 bg-caution/5 text-caution";
  return (
    <div className={`flex items-start gap-2 p-2 rounded-lg border ${cls}`}>
      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-xs font-semibold text-foreground truncate">{title}</div>
        <div className="text-[11px] text-muted-foreground truncate">{detail}</div>
      </div>
    </div>
  );
}

function greetingFor(d: Date) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
function sameDay(a: string, b: string) {
  const da = new Date(a); const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}
function daysDiff(iso: string) {
  return Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
}
