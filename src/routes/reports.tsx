import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtMoney, fmtPct } from "@/lib/calc";
import { startOfWeek } from "@/lib/payroll";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line,
} from "recharts";
import { DollarSign, TrendingUp, Gauge, Package, Printer, FileDown } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "Reports — Foam Guru" }] }),
  component: () => (<OwnerOnly><ReportsPage /></OwnerOnly>),
});

function ReportsPage() {
  const { state } = useStore();
  const [range, setRange] = useState("30");

  const now = new Date();
  const rangeStart = new Date(now);
  if (range === "ytd") rangeStart.setMonth(0, 1);
  else rangeStart.setDate(rangeStart.getDate() - Number(range) + 1);
  rangeStart.setHours(0, 0, 0, 0);
  const inRange = (date: string) => {
    const time = new Date(date).getTime();
    return Number.isFinite(time) && time >= rangeStart.getTime() && time <= now.getTime();
  };
  const jobsInRange = state.jobs.filter((j) => inRange(j.completedAt ?? j.scheduledFor));
  const completed = jobsInRange.filter((j) => j.status === "completed");
  const revenue = completed.reduce((s, j) => s + j.quotedPrice, 0);
  const recordedCosts = completed.filter((j) => j.actualCost != null);
  const cost = recordedCosts.reduce((s, j) => s + (j.actualCost ?? 0), 0);
  const costedRevenue = recordedCosts.reduce((s, j) => s + j.quotedPrice, 0);
  const profit = costedRevenue - cost;
  const margin = costedRevenue > 0 ? (profit / costedRevenue) * 100 : 0;
  const yieldJobs = completed.filter((j) => j.yieldPct != null);
  const avgYield = yieldJobs.length ? yieldJobs.reduce((s, j) => s + (j.yieldPct ?? 0), 0) / yieldJobs.length : 0;
  const totalGal = completed.reduce((s, j) => s + (j.gallonsUsed ?? 0), 0);
  const callbacks = jobsInRange.filter((j) => j.status === "needs_attention").length;
  const weekly = range === "7";
  const chartMap = new Map<string, { week: string; revenue: number; cost: number; yield: number; yieldCount: number }>();
  for (const job of completed) {
    const date = new Date(job.completedAt ?? job.scheduledFor);
    const bucket = weekly ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : startOfWeek(date);
    const key = bucket.toISOString().slice(0, 10);
    const label = bucket.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const row = chartMap.get(key) ?? { week: label, revenue: 0, cost: 0, yield: 0, yieldCount: 0 };
    row.revenue += job.quotedPrice;
    row.cost += job.actualCost ?? 0;
    if (job.yieldPct != null) { row.yield += job.yieldPct; row.yieldCount += 1; }
    chartMap.set(key, row);
  }
  const chartData = [...chartMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => ({
    ...row,
    yield: row.yieldCount ? row.yield / row.yieldCount : 0,
    target: 95,
  }));
  const costCoverage = `${recordedCosts.length}/${completed.length} jobs have recorded costs`;

  function exportCsv() {
    const headers = ["Job", "Customer", "Completed", "Status", "Revenue", "Actual cost", "Profit", "Yield %", "Gallons"];
    const rows = completed.map((job) => {
      const customer = state.customers.find((c) => c.id === job.customerId)?.name ?? "";
      return [
        job.code, customer, job.completedAt ?? job.scheduledFor, job.status,
        job.quotedPrice, job.actualCost ?? "", job.actualCost == null ? "" : job.quotedPrice - job.actualCost,
        job.yieldPct ?? "", job.gallonsUsed ?? "",
      ];
    });
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `foam-guru-report-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Profitability"
        subtitle="Owner view — filter, chart, export."
        actions={
          <>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="ytd">Year to date</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={exportCsv}><FileDown className="h-4 w-4" /> Export CSV</Button>
            <Button size="sm" variant="outline" onClick={() => { window.print(); toast("Print dialog opened"); }}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Revenue" value={fmtMoney(revenue)} icon={DollarSign} tone="secondary" />
        <KpiCard label="Recorded cost" value={fmtMoney(cost)} icon={Package} hint={costCoverage} />
        <KpiCard label="Profit (jobs with costs)" value={fmtMoney(profit)} icon={TrendingUp} tone="primary" hint="Excludes jobs without cost data" />
        <KpiCard label="Margin (jobs with costs)" value={fmtPct(margin, 1)} icon={TrendingUp} tone="primary" />
        <KpiCard label="Avg yield" value={fmtPct(avgYield, 1)} icon={Gauge} tone="secondary" />
        <KpiCard label="Callbacks" value={String(callbacks)} icon={Gauge} tone={callbacks > 0 ? "danger" : "default"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-3">Revenue vs cost</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                <XAxis dataKey="week" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(v: number) => fmtMoney(v)} />
                <Bar dataKey="revenue" fill="var(--secondary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cost" fill="var(--muted-foreground)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5 border-border/50">
          <h3 className="font-bold mb-3">Yield trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData.filter((point) => point.yieldCount > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
                <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis domain={[75, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Line dataKey="target" stroke="var(--muted-foreground)" strokeDasharray="4 4" dot={false} />
                <Line dataKey="yield" stroke="var(--primary)" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-5 border-border/50 overflow-x-auto">
        <h3 className="font-bold mb-3">Job profitability</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <th className="py-2 pr-3">Job</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3 text-right">Revenue</th>
              <th className="py-2 pr-3 text-right">Cost</th><th className="py-2 pr-3 text-right">Profit</th><th className="py-2 text-right">Yield</th>
            </tr>
          </thead>
          <tbody>
            {completed.map((j) => {
              const c = state.customers.find((c) => c.id === j.customerId);
              const p = j.quotedPrice - (j.actualCost ?? 0);
              return (
                <tr key={j.id} className="border-b border-border/40">
                  <td className="py-2 pr-3 font-semibold">{j.code}</td>
                  <td className="py-2 pr-3 text-muted-foreground truncate max-w-[200px]">{c?.name}</td>
                  <td className="py-2 pr-3 text-right">{fmtMoney(j.quotedPrice)}</td>
                  <td className="py-2 pr-3 text-right text-muted-foreground">{j.actualCost == null ? "—" : fmtMoney(j.actualCost)}</td>
                  <td className={"py-2 pr-3 text-right font-bold " + (j.actualCost == null ? "text-muted-foreground" : p > 0 ? "text-ready" : "text-danger")}>{j.actualCost == null ? "—" : fmtMoney(p)}</td>
                  <td className="py-2 text-right">{j.yieldPct == null ? "—" : fmtPct(j.yieldPct, 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-3 text-[11px] text-muted-foreground">Total gallons consumed: {totalGal} · {costCoverage} · Range starts {rangeStart.toLocaleDateString()}</div>
      </Card>
    </div>
  );
}
