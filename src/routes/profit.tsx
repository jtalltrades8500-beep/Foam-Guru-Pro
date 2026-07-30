import { createFileRoute, Link } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useMemo, useState } from "react";
import { useStore, useFinancials } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtMoney, fmtPct, laborRateFor, jobFees } from "@/lib/calc";
import type { Job } from "@/lib/seed";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ComposedChart, Line,
} from "recharts";
import { DollarSign, TrendingUp, TrendingDown, Target, Wallet, Percent, Flag } from "lucide-react";

export const Route = createFileRoute("/profit")({
  head: () => ({
    meta: [
      { title: "Profit Tracker — Foam Guru" },
      { name: "description", content: "Live per-job profit, margin, and monthly targets for your spray foam operation." },
    ],
  }),
  component: () => (<OwnerOnly><ProfitTracker /></OwnerOnly>),
});

type Row = {
  job: Job;
  customer: string;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  estimated: boolean;
};

function ProfitTracker() {
  const { state, set } = useStore();
  const fin = useFinancials();
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "open">("all");
  const [monthlyTarget, setMonthlyTarget] = useState<number>(fin.monthlyProfitTarget);

  const rows: Row[] = useMemo(() => {
    return state.jobs.map((j) => {
      const c = state.customers.find((x) => x.id === j.customerId);
      const product = state.products.find((p) => p.id === j.productId);
      let cost = j.actualCost ?? 0;
      let estimated = false;
      if (!j.actualCost && product) {
        // Estimated cost = material sets + burdened labor + per-job fixed costs (Settings → Financials)
        const bf = j.boardFeetInstalled ?? j.targetBoardFeet;
        const sets = bf / product.theoreticalBfPerSet;
        const material = sets * product.costPerSet;
        const labor = bf * laborRateFor(fin, j.foamType) * (1 + fin.payrollBurdenPct / 100);
        cost = material + labor + jobFees(fin);
        estimated = true;
      }

      const profit = j.quotedPrice - cost;
      const margin = j.quotedPrice > 0 ? (profit / j.quotedPrice) * 100 : 0;
      return {
        job: j,
        customer: c?.name ?? "—",
        revenue: j.quotedPrice,
        cost,
        profit,
        margin,
        estimated,
      };
    });
  }, [state.jobs, state.customers, state.products, fin]);

  const completedRows = rows.filter((r) => r.job.status === "completed");
  const openRows = rows.filter((r) => r.job.status !== "completed");

  const filtered =
    statusFilter === "completed" ? completedRows :
    statusFilter === "open" ? openRows : rows;

  const totalRevenue = completedRows.reduce((s, r) => s + r.revenue, 0);
  const totalCost = completedRows.reduce((s, r) => s + r.cost, 0);
  const totalProfit = totalRevenue - totalCost;
  const avgMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  const pipelineProfit = openRows.reduce((s, r) => s + r.profit, 0);
  const targetPct = monthlyTarget > 0 ? Math.min(100, (totalProfit / monthlyTarget) * 100) : 0;

  const best = [...completedRows].sort((a, b) => b.margin - a.margin)[0];
  const worst = [...completedRows].sort((a, b) => a.margin - b.margin)[0];

  // Monthly aggregation
  const byMonth = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; cost: number; profit: number }>();
    for (const r of completedRows) {
      const d = new Date(r.job.scheduledFor);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
      const cur = map.get(key) ?? { month: label, revenue: 0, cost: 0, profit: 0 };
      cur.revenue += r.revenue;
      cur.cost += r.cost;
      cur.profit += r.profit;
      map.set(key, cur);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => ({
      ...v,
      target: monthlyTarget,
    }));
  }, [completedRows, monthlyTarget]);

  // By customer
  const byCustomer = useMemo(() => {
    const map = new Map<string, { name: string; profit: number; revenue: number; jobs: number }>();
    for (const r of completedRows) {
      const cur = map.get(r.customer) ?? { name: r.customer, profit: 0, revenue: 0, jobs: 0 };
      cur.profit += r.profit; cur.revenue += r.revenue; cur.jobs += 1;
      map.set(r.customer, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.profit - a.profit).slice(0, 6);
  }, [completedRows]);

  function updateActualCost(jobId: string, value: number) {
    set((s) => ({
      ...s,
      jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, actualCost: value } : j)),
    }));
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Profit Tracker"
        subtitle="Live per-job P&L with estimated costs on open jobs and a monthly profit target."
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="target" className="text-xs uppercase tracking-wider text-muted-foreground">Target</Label>
            <Input
              id="target"
              type="number"
              value={monthlyTarget}
              onChange={(e) => setMonthlyTarget(Number(e.target.value) || 0)}
              className="w-28 h-9"
            />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
              <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All jobs</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="open">Open pipeline</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Booked profit" value={fmtMoney(totalProfit)} icon={TrendingUp} tone="primary" hint={`${completedRows.length} completed`} />
        <KpiCard label="Avg margin" value={fmtPct(avgMargin, 1)} icon={Percent} tone="secondary" />
        <KpiCard label="Pipeline profit" value={fmtMoney(pipelineProfit)} icon={Wallet} hint={`${openRows.length} open jobs`} />
        <KpiCard label="Revenue" value={fmtMoney(totalRevenue)} icon={DollarSign} />
      </div>

      <Card className="p-5 border-border/50">
        <div className="flex items-center justify-between mb-3 gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <h3 className="font-bold">Monthly profit target</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {fmtMoney(totalProfit)} of {fmtMoney(monthlyTarget)} · {fmtPct(targetPct, 0)}
            </p>
          </div>
          <Badge variant={targetPct >= 100 ? "default" : "outline"} className={targetPct >= 100 ? "bg-ready text-background" : ""}>
            {targetPct >= 100 ? "Target hit" : `${fmtMoney(Math.max(0, monthlyTarget - totalProfit))} to go`}
          </Badge>
        </div>
        <Progress value={targetPct} className="h-3" />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-3">Monthly profit vs target</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                <XAxis dataKey="month" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                  formatter={(v: number) => fmtMoney(v)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="profit" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Profit" />
                <Line dataKey="target" stroke="var(--secondary)" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Target" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-3">Top customers by profit</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCustomer} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                <XAxis type="number" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <YAxis dataKey="name" type="category" width={120} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                  formatter={(v: number) => fmtMoney(v)}
                />
                <Bar dataKey="profit" fill="var(--secondary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {(best || worst) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {best && (
            <Card className="p-4 border-border/50 flex items-start gap-3">
              <div className="grid place-items-center h-10 w-10 rounded-lg bg-ready/15 text-ready shrink-0">
                <Flag className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Best margin</div>
                <div className="font-bold">{best.job.code} · {best.customer}</div>
                <div className="text-xs text-muted-foreground">{fmtMoney(best.profit)} profit · {fmtPct(best.margin, 1)} margin</div>
              </div>
            </Card>
          )}
          {worst && (
            <Card className="p-4 border-border/50 flex items-start gap-3">
              <div className="grid place-items-center h-10 w-10 rounded-lg bg-danger/15 text-danger shrink-0">
                <TrendingDown className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Weakest margin</div>
                <div className="font-bold">{worst.job.code} · {worst.customer}</div>
                <div className="text-xs text-muted-foreground">{fmtMoney(worst.profit)} profit · {fmtPct(worst.margin, 1)} margin</div>
              </div>
            </Card>
          )}
        </div>
      )}

      <Card className="p-5 border-border/50 overflow-x-auto">
        <h3 className="font-bold mb-3">Per-job profit ledger</h3>
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <th className="py-2 pr-3">Job</th>
              <th className="py-2 pr-3">Customer</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3 text-right">Revenue</th>
              <th className="py-2 pr-3 text-right">Cost</th>
              <th className="py-2 pr-3 text-right">Profit</th>
              <th className="py-2 pr-3 text-right">Margin</th>
              <th className="py-2 text-right">Actual cost</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.job.id} className="border-b border-border/40 align-middle">
                <td className="py-2 pr-3">
                  <Link to="/jobs/$jobId" params={{ jobId: r.job.id }} className="font-semibold hover:text-primary">{r.job.code}</Link>
                </td>
                <td className="py-2 pr-3 text-muted-foreground truncate max-w-[180px]">{r.customer}</td>
                <td className="py-2 pr-3">
                  <Badge variant="outline" className="text-[10px] capitalize">{r.job.status.replace("_", " ")}</Badge>
                </td>
                <td className="py-2 pr-3 text-right">{fmtMoney(r.revenue)}</td>
                <td className="py-2 pr-3 text-right text-muted-foreground">
                  {fmtMoney(r.cost)}
                  {r.estimated && <span className="ml-1 text-[9px] uppercase text-caution">est</span>}
                </td>
                <td className={"py-2 pr-3 text-right font-bold " + (r.profit >= 0 ? "text-ready" : "text-danger")}>
                  {fmtMoney(r.profit)}
                </td>
                <td className="py-2 pr-3 text-right">{fmtPct(r.margin, 1)}</td>
                <td className="py-2 text-right">
                  <Input
                    type="number"
                    defaultValue={r.job.actualCost ?? ""}
                    placeholder={r.estimated ? Math.round(r.cost).toString() : ""}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isNaN(v) && v > 0) updateActualCost(r.job.id, v);
                    }}
                    className="h-8 w-28 ml-auto text-right"
                  />
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="py-6 text-center text-muted-foreground text-xs">No jobs match this filter.</td></tr>
            )}
          </tbody>
        </table>
        <div className="mt-3 text-[11px] text-muted-foreground">
          Cost marked "est" uses your Settings → Financials numbers: material sets × cost/set + {fmtMoney(fin.laborPerBfClosed)}/bf labor +{fin.payrollBurdenPct}% burden + {fmtMoney(jobFees(fin))} per-job costs. Enter an actual cost to override.
        </div>
      </Card>

      <div className="text-xs text-muted-foreground">
        Need deeper trend charts and revenue vs cost history? See <Link to="/reports" className="text-primary underline">Reports</Link>.
      </div>
    </div>
  );
}
