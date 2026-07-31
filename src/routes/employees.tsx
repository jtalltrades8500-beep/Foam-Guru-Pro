import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { OwnerOnly } from "@/components/owner-only";
import { PageHeader } from "@/components/page-header";
import { useStore, type Employee, type CompanyProfile } from "@/lib/store";
import { computeWeeklyPay, fmtWeekRange, startOfWeek } from "@/lib/payroll";
import { programProgress, currentDayNumber } from "@/lib/apprentice";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, ChevronLeft, ChevronRight, DollarSign, Clock, Building2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { fmtMoney } from "@/lib/calc";
import { listInvites, createInvite, revokeInvite } from "@/lib/invites.functions";


export const Route = createFileRoute("/employees")({
  head: () => ({ meta: [{ title: "Employees — Foam Guru" }] }),
  component: () => (<OwnerOnly><EmployeesPage /></OwnerOnly>),
});

const uid = () => Math.random().toString(36).slice(2, 10);

function EmployeesPage() {
  const { state, set } = useStore();
  const [tab, setTab] = useState("roster");

  return (
    <div className="space-y-5">
      <PageHeader title="Company" subtitle="Team roster, payroll, and company info. Owner-only." />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="roster">Roster</TabsTrigger>
          <TabsTrigger value="invites">Invites</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="company">Company profile</TabsTrigger>
        </TabsList>
        <TabsContent value="roster" className="mt-4"><Roster /></TabsContent>
        <TabsContent value="invites" className="mt-4"><Invites /></TabsContent>
        <TabsContent value="payroll" className="mt-4"><Payroll /></TabsContent>
        <TabsContent value="company" className="mt-4"><CompanyForm /></TabsContent>
      </Tabs>
    </div>
  );
}

function Invites() {
  const listFn = useServerFn(listInvites);
  const createFn = useServerFn(createInvite);
  const revokeFn = useServerFn(revokeInvite);
  const [rows, setRows] = useState<{ email: string; role: string; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"owner" | "field">("field");
  const [sendEmail, setSendEmail] = useState(true);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const res = await listFn();
      setRows(res.invites);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load invites");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  async function invite() {
    if (!email.trim()) { toast.error("Email required"); return; }
    setBusy(true);
    try {
      const res = await createFn({ data: { email: email.trim(), role, sendEmail } });
      if (res.emailSent) toast.success(`Invite sent to ${email}`);
      else if (sendEmail && res.emailError) toast.warning(`Added to allow-list. Email failed: ${res.emailError}`);
      else toast.success(`${email} added to allow-list`);
      setEmail("");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(target: string) {
    if (!confirm(`Revoke access for ${target}?`)) return;
    try {
      await revokeFn({ data: { email: target } });
      toast.success("Access revoked");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 border-border/50 space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          <h3 className="font-bold">Invite a team member</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Adds the email to the sign-in allow-list. If "Send email" is on, they receive a magic-link invite to set their password.
        </p>
        <div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
          <Input type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select value={role} onValueChange={(r) => setRole(r as "owner" | "field")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="field">Field Tech</SelectItem>
              <SelectItem value="owner">Owner</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={invite} disabled={busy}>
            <Send className="h-4 w-4" /> {busy ? "Sending…" : "Invite"}
          </Button>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-surface-2 border border-border/50 p-3">
          <div>
            <div className="text-sm font-semibold">Send email invite</div>
            <div className="text-xs text-muted-foreground">Off = allow-list only (they sign in on their own)</div>
          </div>
          <Switch checked={sendEmail} onCheckedChange={setSendEmail} />
        </div>
      </Card>

      <Card className="border-border/50 overflow-hidden">
        <div className="px-4 py-2 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/50 bg-surface-2">
          Allowed accounts
        </div>
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground text-center">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">No invites yet.</div>
        ) : (
          rows.map((r) => (
            <div key={r.email} className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border/40 last:border-0">
              <div className="min-w-0">
                <div className="font-bold truncate">{r.email}</div>
                <div className="text-[11px] text-muted-foreground">Added {new Date(r.created_at).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">{r.role.replace("_", " ")}</Badge>
                <Button size="sm" variant="ghost" onClick={() => revoke(r.email)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

function Roster() {
  const { state, set } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [sendInvite, setSendInvite] = useState(true);
  const [saving, setSaving] = useState(false);
  const inviteFn = useServerFn(createInvite);

  function newEmployee(): Employee {
    return { id: uid(), name: "", role: "Sprayer", active: true, payType: "hourly", hourlyRate: 25 };
  }

  function openNew() { setEditing(newEmployee()); setSendInvite(true); setOpen(true); }
  function openEdit(e: Employee) { setEditing({ ...e }); setSendInvite(false); setOpen(true); }

  async function save() {
    if (!editing) return;
    if (!editing.name.trim()) { toast.error("Name required"); return; }
    if (editing.payType === "daily" && (editing.dailyRate ?? 0) < 0) { toast.error("Day rate must be >= 0"); return; }
    if (editing.payType === "hourly" && (editing.hourlyRate ?? 0) < 0) { toast.error("Rate must be >= 0"); return; }
    const isNew = !state.employees.some((x) => x.id === editing.id);
    setSaving(true);
    set((s) => {
      const exists = s.employees.some((x) => x.id === editing.id);
      const employees = exists ? s.employees.map((x) => x.id === editing.id ? editing : x) : [...s.employees, editing];
      return { ...s, employees };
    });

    const email = editing.email?.trim().toLowerCase();
    if (isNew && sendInvite && email) {
      try {
        const inviteRole: "owner" | "field" = editing.role === "Owner" ? "owner" : "field";
        const res = await inviteFn({ data: { email, role: inviteRole, sendEmail: true } });
        if (res.merged && res.emailSent) toast.success(`Linked existing account · magic link sent to ${email}`);
        else if (res.merged) toast.success(`Linked existing account for ${email}`);
        else if (res.emailSent) toast.success(`Invite sent to ${email}`);
        else toast.warning(`Saved · email failed: ${res.emailError ?? "unknown"}`);
      } catch (err: any) {
        toast.warning(`Saved · invite failed: ${err?.message ?? "unknown"}`);
      }
    } else if (isNew && sendInvite && !email) {
      toast.success("Saved (add an email to send an invite)");
    } else {
      toast.success("Saved");
    }
    setSaving(false);
    setOpen(false);
  }
  function remove(id: string) {
    if (!confirm("Remove this employee?")) return;
    set((s) => ({ ...s, employees: s.employees.filter((x) => x.id !== id) }));
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Add employee</Button>
          </SheetTrigger>
          <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader><SheetTitle>{editing?.name || "New employee"}</SheetTitle></SheetHeader>
            {editing && (
              <EmployeeForm
                value={editing}
                onChange={setEditing}
                onSave={save}
                saving={saving}
                isNew={!state.employees.some((x) => x.id === editing.id)}
                sendInvite={sendInvite}
                onSendInviteChange={setSendInvite}
              />
            )}
          </SheetContent>
        </Sheet>
      </div>

      {state.employees.length === 0 ? (
        <Card className="p-8 text-center border-border/50 text-sm text-muted-foreground">
          No employees yet. Add your first team member to start tracking payroll.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {state.employees.map((e) => (
            <Card key={e.id} className="p-4 border-border/50">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="grid place-items-center h-11 w-11 rounded-full bg-primary/15 text-primary font-black shrink-0">
                    {e.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold truncate">{e.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {e.role}{e.hireDate ? ` · since ${e.hireDate}` : ""}
                      {state.apprenticeProgress?.[e.id] && (() => {
                        const rec = state.apprenticeProgress[e.id];
                        const p = programProgress(rec);
                        const dnum = currentDayNumber(rec);
                        return (
                          <span className="ml-1 text-primary">
                            · {rec.signedOffAt ? "Graduated" : `Day ${dnum ?? 1}/10 · ${p.pct}%`}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                <Badge variant={e.active ? "default" : "outline"} className={e.active ? "bg-ready/15 text-ready border-ready/30" : ""}>
                  {e.active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-surface-2 border border-border/50 p-2">
                  <div className="text-[10px] uppercase text-muted-foreground">Pay</div>
                  <div className="font-bold">
                    {e.payType === "hourly"
                      ? `${fmtMoney(e.hourlyRate ?? 0)}/hr`
                      : e.payType === "daily"
                        ? `${fmtMoney(e.dailyRate ?? 0)}/day`
                        : `${fmtMoney(e.annualSalary ?? 0)}/yr`}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-border/50 p-2">
                  <div className="text-[10px] uppercase text-muted-foreground">Contact</div>
                  <div className="font-bold truncate">{e.phone || e.email || "—"}</div>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(e)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => remove(e.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function EmployeeForm({ value, onChange, onSave, saving, isNew, sendInvite, onSendInviteChange }: { value: Employee; onChange: (e: Employee) => void; onSave: () => void; saving?: boolean; isNew?: boolean; sendInvite?: boolean; onSendInviteChange?: (v: boolean) => void }) {
  const v = value;
  const up = (patch: Partial<Employee>) => onChange({ ...v, ...patch });
  return (
    <div className="space-y-3 mt-4">
      <div><Label>Name</Label><Input value={v.name} onChange={(e) => up({ name: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label>Role</Label>
          <Select value={v.role} onValueChange={(r) => up({ role: r as Employee["role"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Owner", "Sprayer", "Helper", "Foreman", "Apprentice", "Office", "Other"].map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Hire date</Label>
          <Input type="date" value={v.hireDate ?? ""} onChange={(e) => up({ hireDate: e.target.value })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><Label>Phone</Label><Input value={v.phone ?? ""} onChange={(e) => up({ phone: e.target.value })} /></div>
        <div><Label>Email</Label><Input type="email" value={v.email ?? ""} onChange={(e) => up({ email: e.target.value })} /></div>
      </div>

      <div className="rounded-lg border border-border/60 p-3 space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm">Pay type</Label>
          <Select value={v.payType} onValueChange={(p) => up({ payType: p as Employee["payType"] })}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="salary">Salary</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {v.payType === "hourly" ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Hourly rate ($)</Label>
              <Input type="number" step="0.01" min={0} value={v.hourlyRate ?? 0}
                onChange={(e) => up({ hourlyRate: parseFloat(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>OT rate ($)</Label>
              <Input type="number" step="0.01" min={0}
                placeholder={((v.hourlyRate ?? 0) * 1.5).toFixed(2)}
                value={v.overtimeRate ?? ""}
                onChange={(e) => up({ overtimeRate: e.target.value === "" ? undefined : parseFloat(e.target.value) })} />
            </div>
          </div>
        ) : v.payType === "daily" ? (
          <div>
            <Label>Day rate ($ per day worked)</Label>
            <Input type="number" step="5" min={0} value={v.dailyRate ?? 0}
              onChange={(e) => up({ dailyRate: parseFloat(e.target.value) || 0 })} />
            <p className="text-[11px] text-muted-foreground mt-1">Paid per distinct day with a logged session — no overtime.</p>
          </div>
        ) : (
          <div>
            <Label>Annual salary ($)</Label>
            <Input type="number" step="100" min={0} value={v.annualSalary ?? 0}
              onChange={(e) => up({ annualSalary: parseFloat(e.target.value) || 0 })} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg bg-surface-2 border border-border/50 p-3">
        <div>
          <div className="text-sm font-semibold">Active</div>
          <div className="text-xs text-muted-foreground">Inactive employees are hidden from payroll</div>
        </div>
        <Switch checked={v.active} onCheckedChange={(a) => up({ active: a })} />
      </div>
      <div><Label>Notes</Label><Textarea rows={2} value={v.notes ?? ""} onChange={(e) => up({ notes: e.target.value })} /></div>

      {isNew && (
        <div className="flex items-center justify-between rounded-lg bg-primary/5 border border-primary/30 p-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold flex items-center gap-2"><Mail className="h-4 w-4" /> Send invite email</div>
            <div className="text-xs text-muted-foreground truncate">
              {v.email ? `Magic-link invite to ${v.email}` : "Add an email above to send an invite"}
            </div>
          </div>
          <Switch checked={!!sendInvite && !!v.email} disabled={!v.email} onCheckedChange={(x) => onSendInviteChange?.(x)} />
        </div>
      )}

      <Button className="w-full" onClick={onSave} disabled={saving}>
        {saving ? "Saving…" : isNew && sendInvite && v.email ? "Save & send invite" : "Save employee"}
      </Button>
    </div>
  );
}

function Payroll() {
  const { state } = useStore();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const active = state.employees.filter((e) => e.active);
  const rows = useMemo(() => computeWeeklyPay(active, state.sessions, anchor), [active, state.sessions, anchor]);
  const total = rows.reduce((s, r) => s + r.gross, 0);
  const totalHours = rows.reduce((s, r) => s + r.hours, 0);

  function shift(days: number) {
    const n = new Date(anchor); n.setDate(n.getDate() + days); setAnchor(startOfWeek(n));
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 border-border/50 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={() => shift(-7)}><ChevronLeft className="h-4 w-4" /></Button>
          <div className="font-bold text-sm min-w-40 text-center">{fmtWeekRange(anchor)}</div>
          <Button size="icon" variant="outline" onClick={() => shift(7)}><ChevronRight className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" onClick={() => setAnchor(startOfWeek(new Date()))}>This week</Button>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-muted-foreground" /><span className="font-bold">{totalHours.toFixed(1)}</span> hrs</div>
          <div className="flex items-center gap-1.5"><DollarSign className="h-4 w-4 text-primary" /><span className="font-black text-primary">{fmtMoney(total)}</span></div>
        </div>
      </Card>

      {active.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground border-border/50">Add employees to see payroll.</Card>
      ) : (
        <Card className="border-border/50 overflow-hidden">
          <div className="grid grid-cols-6 gap-2 px-4 py-2 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/50 bg-surface-2">
            <div className="col-span-2">Employee</div>
            <div className="text-right">Hours</div>
            <div className="text-right">Reg / OT</div>
            <div className="text-right">Rate</div>
            <div className="text-right">Gross</div>
          </div>
          {rows.map((r) => (
            <div key={r.employee.id} className="grid grid-cols-6 gap-2 px-4 py-3 text-sm border-b border-border/40 last:border-0 items-center">
              <div className="col-span-2 min-w-0">
                <div className="font-bold truncate">{r.employee.name}</div>
                <div className="text-[11px] text-muted-foreground">{r.employee.role} · {r.sessionCount} session{r.sessionCount === 1 ? "" : "s"}</div>
              </div>
              <div className="text-right font-mono">{r.hours.toFixed(2)}</div>
              <div className="text-right font-mono text-xs text-muted-foreground">{r.regularHours.toFixed(1)} / {r.overtimeHours.toFixed(1)}</div>
              <div className="text-right font-mono text-xs">
                {r.employee.payType === "hourly"
                  ? `${fmtMoney(r.employee.hourlyRate ?? 0)}/h`
                  : r.employee.payType === "daily"
                    ? `${fmtMoney(r.employee.dailyRate ?? 0)}/day × ${r.daysWorked ?? 0}d`
                    : `${fmtMoney((r.employee.annualSalary ?? 0) / 52)}/wk`}
              </div>
              <div className="text-right font-black text-primary">{fmtMoney(r.gross)}</div>
            </div>
          ))}
        </Card>
      )}
      <p className="text-xs text-muted-foreground">
        Hours come from Field job sessions tagged with each employee as the current sprayer. Overtime kicks in past 40 hrs/week at 1.5× (or custom OT rate).
      </p>
    </div>
  );
}

function CompanyForm() {
  const { state, set } = useStore();
  const [c, setC] = useState<CompanyProfile>(state.company);
  const up = (patch: Partial<CompanyProfile>) => setC((x) => ({ ...x, ...patch }));

  function save() {
    if (!c.legalName.trim()) { toast.error("Legal name required"); return; }
    set((s) => ({ ...s, company: c, companyName: c.dba || c.legalName }));
    toast.success("Company profile saved");
  }

  return (
    <Card className="p-5 border-border/50 space-y-4">
      <div className="flex items-center gap-2">
        <Building2 className="h-5 w-5 text-primary" />
        <h3 className="font-bold">Company profile</h3>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div><Label>Legal name</Label><Input value={c.legalName} onChange={(e) => up({ legalName: e.target.value })} /></div>
        <div><Label>DBA / trade name</Label><Input value={c.dba ?? ""} onChange={(e) => up({ dba: e.target.value })} /></div>
        <div className="md:col-span-2"><Label>Street</Label><Input value={c.street ?? ""} onChange={(e) => up({ street: e.target.value })} /></div>
        <div><Label>City</Label><Input value={c.city ?? ""} onChange={(e) => up({ city: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><Label>State</Label><Input value={c.state ?? ""} onChange={(e) => up({ state: e.target.value })} /></div>
          <div><Label>ZIP</Label><Input value={c.zip ?? ""} onChange={(e) => up({ zip: e.target.value })} /></div>
        </div>
        <div><Label>EIN / Tax ID</Label><Input value={c.ein ?? ""} onChange={(e) => up({ ein: e.target.value })} /></div>
        <div><Label>Contractor license #</Label><Input value={c.licenseNumber ?? ""} onChange={(e) => up({ licenseNumber: e.target.value })} /></div>
        <div><Label>Insurance carrier</Label><Input value={c.insuranceCarrier ?? ""} onChange={(e) => up({ insuranceCarrier: e.target.value })} /></div>
        <div><Label>Policy #</Label><Input value={c.insurancePolicy ?? ""} onChange={(e) => up({ insurancePolicy: e.target.value })} /></div>
        <div><Label>Phone</Label><Input value={c.phone ?? ""} onChange={(e) => up({ phone: e.target.value })} /></div>
        <div><Label>Email</Label><Input type="email" value={c.email ?? ""} onChange={(e) => up({ email: e.target.value })} /></div>
        <div><Label>Website</Label><Input value={c.website ?? ""} onChange={(e) => up({ website: e.target.value })} /></div>
        <div><Label>Logo URL</Label><Input value={c.logoUrl ?? ""} onChange={(e) => up({ logoUrl: e.target.value })} /></div>
      </div>
      <Button onClick={save}>Save company profile</Button>
    </Card>
  );
}
