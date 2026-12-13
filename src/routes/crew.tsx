import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useStore } from "@/lib/store";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Award, CheckCircle2, Plus, Pencil } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { fmtPct } from "@/lib/calc";
import type { CrewMember } from "@/lib/seed";
import { toast } from "sonner";

export const Route = createFileRoute("/crew")({
  head: () => ({ meta: [{ title: "Crew — Foam Guru" }] }),
  component: () => (<OwnerOnly><CrewPage /></OwnerOnly>),
});

function CrewPage() {
  const { state, set } = useStore();
  const [editing, setEditing] = useState<CrewMember | null>(null);
  const [certsText, setCertsText] = useState("");
  const yearStart = new Date(new Date().getFullYear(), 0, 1).getTime();
  const crewStats = state.crew.map((member) => {
    const assignedJobs = state.jobs.filter((job) => job.crewIds.includes(member.id));
    const measuredYields = assignedJobs.filter((job) => job.status === "completed" && job.yieldPct != null);
    const loggedHours = member.employeeId ? state.sessions.reduce((sum, session) => {
      const entries = session.laborEntries?.filter((entry) => entry.employeeId === member.employeeId) ?? [];
      return sum + entries.reduce((entrySum, entry) => {
        const start = new Date(entry.startedAt).getTime();
        const end = entry.endedAt ? new Date(entry.endedAt).getTime() : Date.now();
        return entrySum + Math.max(0, Math.min(end, Date.now()) - Math.max(start, yearStart)) / 3600000;
      }, 0);
    }, 0) : 0;
    return {
      member,
      hours: loggedHours || member.triggerHoursYtd,
      yield: measuredYields.length ? measuredYields.reduce((sum, job) => sum + (job.yieldPct ?? 0), 0) / measuredYields.length : member.avgYieldPct,
      callbacks: assignedJobs.filter((job) => job.status === "needs_attention").length,
    };
  });
  const chartData = crewStats.map(({ member, yield: crewYield }) => ({ name: member.name.split(" ")[0], yield: crewYield, quality: member.qualityScore }));

  function editCrew(member?: CrewMember) {
    setEditing(member ? { ...member, certs: [...member.certs] } : {
      id: `crew-${crypto.randomUUID()}`, name: "", role: "Sprayer", certs: [],
      active: true, triggerHoursYtd: 0, avgYieldPct: 0, qualityScore: 0, callbacks: 0,
    });
    setCertsText(member?.certs.join(", ") ?? "");
  }

  function saveCrew() {
    if (!editing?.name.trim()) return toast.error("Name is required");
    const saved = { ...editing, name: editing.name.trim(), certs: certsText.split(",").map((x) => x.trim()).filter(Boolean) };
    set((s) => ({
      ...s,
      crew: s.crew.some((c) => c.id === saved.id)
        ? s.crew.map((c) => c.id === saved.id ? saved : c)
        : [...s.crew, saved],
    }));
    setEditing(null);
    toast.success("Crew member saved");
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Crew" subtitle="Manage crew, link payroll employees, and review performance." actions={
        <Button size="sm" onClick={() => editCrew()}><Plus className="h-4 w-4" /> Add crew member</Button>
      } />

      <Sheet open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader><SheetTitle>{state.crew.some((c) => c.id === editing?.id) ? "Edit crew member" : "Add crew member"}</SheetTitle></SheetHeader>
          {editing && <div className="grid gap-3 p-4">
            <div className="grid gap-1.5"><Label>Name</Label><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Role</Label>
              <Select value={editing.role} onValueChange={(role) => setEditing({ ...editing, role: role as CrewMember["role"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                  {(["Lead Sprayer", "Sprayer", "Helper", "Foreman"] as const).map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5"><Label>Payroll employee</Label>
              <Select value={editing.employeeId ?? "none"} onValueChange={(id) => setEditing({ ...editing, employeeId: id === "none" ? undefined : id })}>
                <SelectTrigger><SelectValue placeholder="Not linked" /></SelectTrigger><SelectContent>
                  <SelectItem value="none">Not linked</SelectItem>
                  {state.employees.map((employee) => <SelectItem key={employee.id} value={employee.id}>{employee.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5"><Label>SMS phone (optional)</Label><Input type="tel" value={editing.phone ?? ""} onChange={(e) => setEditing({ ...editing, phone: e.target.value || undefined })} placeholder="+1 337 555 0100" /></div>
            <div className="grid gap-1.5"><Label>Certifications (comma-separated)</Label><Input value={certsText} onChange={(e) => setCertsText(e.target.value)} placeholder="SPFA PCP, OSHA 10" /></div>
            <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={editing.active} onCheckedChange={(active) => setEditing({ ...editing, active })} /></div>
          </div>}
          <SheetFooter><Button onClick={saveCrew} disabled={!editing}>Save crew member</Button></SheetFooter>
        </SheetContent>
      </Sheet>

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
        {state.crew.length === 0 && <Card className="p-6 border-dashed text-center text-sm text-muted-foreground md:col-span-2 xl:col-span-3">No crew members yet. Add a crew member or load sample data in Settings.</Card>}
        {crewStats.map(({ member: c, hours, yield: crewYield, callbacks }) => (
          <Card key={c.id} className="p-4 border-border/50">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid place-items-center h-11 w-11 rounded-full bg-primary/15 text-primary font-black shrink-0">{c.name.split(" ").map((n) => n[0]).join("")}</div>
                <div className="min-w-0">
                  <div className="font-bold truncate">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.role}{c.employeeId ? ` · payroll: ${state.employees.find((employee) => employee.id === c.employeeId)?.name ?? "unlinked"}` : " · no payroll link"}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => editCrew(c)}><Pencil className="h-4 w-4" /></Button>
                <Badge variant={c.active ? "default" : "outline"} className={c.active ? "bg-ready/15 text-ready border-ready/30" : ""}>{c.active ? "Active" : "Inactive"}</Badge>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {c.certs.map((cert) => <Badge key={cert} variant="outline" className="text-[10px]"><Award className="h-3 w-3" /> {cert}</Badge>)}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <M k="Trigger hrs YTD" v={String(Math.round(hours * 10) / 10)} />
              <M k="Callbacks" v={String(state.jobs.some((job) => job.crewIds.includes(c.id)) ? callbacks : c.callbacks)} />
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1"><span>Avg yield</span><span>{fmtPct(crewYield)}</span></div>
              <Progress value={crewYield} />
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground mt-2 mb-1"><span>Quality score</span><span>{c.qualityScore}</span></div>
              <Progress value={c.qualityScore} />
            </div>
            <div className="mt-4 flex items-start gap-2 text-xs p-2.5 rounded-lg bg-secondary/5 border border-secondary/20">
              <CheckCircle2 className="h-3.5 w-3.5 text-secondary mt-0.5 shrink-0" />
              <span className="text-muted-foreground">{coachingTip(crewYield, c.qualityScore)}</span>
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
