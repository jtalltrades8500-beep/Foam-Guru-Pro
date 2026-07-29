import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Award, CheckCircle2 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { fmtPct } from "@/lib/calc";

export const Route = createFileRoute("/crew")({
  head: () => ({ meta: [{ title: "Crew — Foam Guru" }] }),
  component: () => (<OwnerOnly><CrewPage /></OwnerOnly>),
});

function CrewPage() {
  const { state } = useStore();
  const chartData = state.crew.map((c) => ({ name: c.name.split(" ")[0], yield: c.avgYieldPct, quality: c.qualityScore }));

  return (
    <div className="space-y-5">
      <PageHeader title="Crew" subtitle="Coaching, hours, yield, and rotations. Focus on trends, not one-offs." />

      <Card className="p-5 border-border/50">
        <h3 className="font-bold text-sm mb-4">Sprayer performance (avg yield % vs quality score)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
              <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
              <Bar dataKey="yield" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="quality" fill="var(--secondary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {state.crew.map((c) => (
          <Card key={c.id} className="p-4 border-border/50">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid place-items-center h-11 w-11 rounded-full bg-primary/15 text-primary font-black shrink-0">{c.name.split(" ").map((n) => n[0]).join("")}</div>
                <div className="min-w-0">
                  <div className="font-bold truncate">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.role}</div>
                </div>
              </div>
              <Badge variant={c.active ? "default" : "outline"} className={c.active ? "bg-ready/15 text-ready border-ready/30" : ""}>{c.active ? "Active" : "Inactive"}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {c.certs.map((cert) => <Badge key={cert} variant="outline" className="text-[10px]"><Award className="h-3 w-3" /> {cert}</Badge>)}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <M k="Trigger hrs YTD" v={String(c.triggerHoursYtd)} />
              <M k="Callbacks" v={String(c.callbacks)} />
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1"><span>Avg yield</span><span>{fmtPct(c.avgYieldPct)}</span></div>
              <Progress value={c.avgYieldPct} />
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground mt-2 mb-1"><span>Quality score</span><span>{c.qualityScore}</span></div>
              <Progress value={c.qualityScore} />
            </div>
            <div className="mt-4 flex items-start gap-2 text-xs p-2.5 rounded-lg bg-secondary/5 border border-secondary/20">
              <CheckCircle2 className="h-3.5 w-3.5 text-secondary mt-0.5 shrink-0" />
              <span className="text-muted-foreground">{coachingTip(c.avgYieldPct, c.qualityScore)}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function M({ k, v }: { k: string; v: string }) {
  return <div className="rounded-lg bg-surface-2 border border-border/50 p-2"><div className="text-[10px] uppercase text-muted-foreground">{k}</div><div className="font-bold">{v}</div></div>;
}

function coachingTip(y: number, q: number) {
  if (y >= 95 && q >= 92) return "Strong yield and quality — mentor a helper this month.";
  if (y < 90) return "Yield trending low — review lift thickness and hose temps together.";
  if (q < 88) return "Quality dips — pair on next closed-cell job and rebuild the readiness habit.";
  return "Consistent performer — keep the rotation cadence steady.";
}
