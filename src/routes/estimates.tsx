import { createFileRoute, Link } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Send, ArrowRightLeft, Sparkles, Loader2, AlertTriangle, CalendarDays, ClipboardCheck } from "lucide-react";
import { boardFeet, fmtMoney, fmtNum } from "@/lib/calc";
import { toast } from "sonner";
import type { Estimate, Job } from "@/lib/seed";
import { draftEstimate } from "@/lib/estimate-ai.functions";

export const Route = createFileRoute("/estimates")({
  head: () => ({ meta: [{ title: "Estimates — Foam Guru" }] }),
  component: () => (<OwnerOnly><EstimatesPage /></OwnerOnly>),
});

function EstimatesPage() {
  const { state, set } = useStore();
  const [open, setOpen] = useState(false);
  const [conversionEstimate, setConversionEstimate] = useState<Estimate | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Estimates"
        subtitle="Quote fast. Approve to job in one click."
        actions={
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button size="sm" className="gradient-primary text-primary-foreground font-bold"><Plus className="h-4 w-4" /> New Estimate</Button></SheetTrigger>
            <NewEstimateSheet onCreate={(e, compose) => {
              set((s) => ({ ...s, estimates: [e, ...s.estimates] }));
              setOpen(false);
              toast.success(`${e.code} saved as a draft`);
              if (compose) composeEstimateEmail(e, state.customers.find((c) => c.id === e.customerId)?.email);
            }} />
          </Sheet>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.estimates.map((e) => {
          const c = state.customers.find((c) => c.id === e.customerId);
          const p = state.products.find((p) => p.id === e.productId);
          const bf = e.areas.reduce((s, a) => s + boardFeet(a.lengthFt, a.widthFt, a.thicknessIn), 0);
          return (
            <Card key={e.id} className="p-4 border-border/50">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">{e.code}</div>
                  <div className="font-bold truncate">{c?.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{p?.name} · {fmtNum(bf)} bf</div>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</div>
                  <div className="text-xl font-black">{fmtMoney(e.total)}</div>
                </div>
                <div className="flex gap-1">
                  {e.status === "draft" && <Button size="sm" variant="ghost" onClick={() => composeEstimateEmail(e, c?.email)}>Compose email</Button>}
                  {e.status === "draft" && <Button size="sm" variant="outline" onClick={() => {
                    if (!confirm("Only mark this estimate sent after you have sent it to the customer.")) return;
                    set((s) => ({ ...s, estimates: s.estimates.map((x) => x.id === e.id ? { ...x, status: "sent" } : x) }));
                    toast.success("Estimate marked sent");
                  }}>Mark sent</Button>}
                  {e.status === "sent" && <Button size="sm" variant="ghost" onClick={() => { set((s) => ({ ...s, estimates: s.estimates.map((x) => x.id === e.id ? { ...x, status: "viewed" } : x) })); toast("Marked viewed"); }}>Mark viewed</Button>}
                  {(e.status === "sent" || e.status === "viewed" || e.status === "draft") && (
                    <Button size="sm" variant="outline" onClick={() => { set((s) => ({ ...s, estimates: s.estimates.map((x) => x.id === e.id ? { ...x, status: "approved" } : x) })); toast.success("Approved"); }}>Approve</Button>
                  )}
                  {e.status === "approved" && !e.convertedToJobId && (
                    <Button size="sm" className="gradient-primary text-primary-foreground font-bold" onClick={() => setConversionEstimate(e)}>
                      <ArrowRightLeft className="h-3.5 w-3.5" /> To Job
                    </Button>
                  )}
                  {e.convertedToJobId && (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/jobs/$jobId" params={{ jobId: e.convertedToJobId }}>Open job</Link>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {conversionEstimate && (
        <ConvertEstimateDialog
          key={conversionEstimate.id}
          estimate={conversionEstimate}
          onOpenChange={(isOpen) => { if (!isOpen) setConversionEstimate(null); }}
          onConfirm={(job) => {
            set((s) => ({
              ...s,
              jobs: [job, ...s.jobs],
              estimates: s.estimates.map((e) =>
                e.id === conversionEstimate.id ? { ...e, convertedToJobId: job.id } : e,
              ),
            }));
            setConversionEstimate(null);
            toast.success(`${job.code} created from ${conversionEstimate.code}`);
          }}
        />
      )}
    </div>
  );
}

function ConvertEstimateDialog({
  estimate,
  onOpenChange,
  onConfirm,
}: {
  estimate: Estimate;
  onOpenChange: (open: boolean) => void;
  onConfirm: (job: Job) => void;
}) {
  const { state } = useStore();
  const initialCustomer = state.customers.find((customer) => customer.id === estimate.customerId);
  const initialAddress = splitCustomerAddress(initialCustomer?.address);
  const estimateBoardFeet = estimate.areas.reduce(
    (total, area) => total + boardFeet(area.lengthFt, area.widthFt, area.thicknessIn),
    0,
  );
  const [customerId, setCustomerId] = useState(estimate.customerId);
  const [address, setAddress] = useState(initialAddress.address);
  const [city, setCity] = useState(initialAddress.city);
  const [scope, setScope] = useState(() => estimate.areas.map((area) =>
    `${area.name}: ${area.lengthFt} × ${area.widthFt} ft @ ${area.thicknessIn}"`,
  ).join("\n"));
  const [productId, setProductId] = useState(estimate.productId);
  const [thickness, setThickness] = useState(estimate.areas[0]?.thicknessIn ?? 2);
  const [targetBoardFeet, setTargetBoardFeet] = useState(Math.round(estimateBoardFeet));
  const [quotedPrice, setQuotedPrice] = useState(estimate.total);
  const [scheduledLocal, setScheduledLocal] = useState(defaultScheduleInput);
  const [crewIds, setCrewIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  const selectedCustomer = state.customers.find((customer) => customer.id === customerId);
  const selectedProduct = state.products.find((item) => item.id === productId);
  const jobCode = nextJobCode(state.jobs);
  const scheduledDate = scheduledLocal ? new Date(scheduledLocal) : null;

  function handleCustomerChange(nextCustomerId: string) {
    setCustomerId(nextCustomerId);
    const nextCustomer = state.customers.find((customer) => customer.id === nextCustomerId);
    const site = splitCustomerAddress(nextCustomer?.address);
    setAddress(site.address);
    setCity(site.city);
  }

  function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCustomer) { toast.error("Choose a customer for this job"); return; }
    if (!address.trim()) { toast.error("Enter the job site address"); return; }
    if (!city.trim()) { toast.error("Enter the job site city and state"); return; }
    if (!scope.trim()) { toast.error("Add the work scope"); return; }
    if (!selectedProduct) { toast.error("Choose a foam product"); return; }
    if (!Number.isFinite(thickness) || thickness <= 0) { toast.error("Enter a valid target thickness"); return; }
    if (!Number.isFinite(targetBoardFeet) || targetBoardFeet <= 0) { toast.error("Enter valid target board feet"); return; }
    if (!Number.isFinite(quotedPrice) || quotedPrice < 0) { toast.error("Enter a valid quoted price"); return; }
    if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) { toast.error("Choose a valid schedule date and time"); return; }
    if (scheduledDate.getTime() <= Date.now()) { toast.error("Choose a future schedule date and time"); return; }

    onConfirm({
      id: `j-${Date.now()}`,
      code: jobCode,
      customerId,
      address: address.trim(),
      city: city.trim(),
      scope: scope.trim(),
      foamType: selectedProduct.type,
      targetThicknessIn: thickness,
      targetBoardFeet: Math.round(targetBoardFeet),
      quotedPrice: Math.round(quotedPrice * 100) / 100,
      status: "scheduled",
      scheduledFor: scheduledDate.toISOString(),
      crewIds,
      productId,
      notes: notes.trim() || undefined,
    });
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-primary" /> Review job before creating</DialogTitle>
          <DialogDescription>
            Confirm the site, scope, crew, and schedule from estimate {estimate.code}. Nothing is created until you confirm.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="space-y-5">
          <Card className="border-primary/40 bg-primary/5 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-primary">Job preview · {jobCode}</div>
                <div className="mt-1 font-bold">{selectedCustomer?.name ?? "Select a customer"}</div>
                <div className="mt-1 text-xs text-muted-foreground">{address || "Site address needed"}{city ? ` · ${city}` : ""}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Quoted total</div>
                <div className="text-xl font-black">{fmtMoney(quotedPrice || 0)}</div>
              </div>
            </div>
            <div className="mt-3 grid gap-2 border-t border-primary/20 pt-3 text-xs sm:grid-cols-3">
              <div><span className="text-muted-foreground">Product</span><div className="font-semibold">{selectedProduct?.name ?? "Choose a product"}</div></div>
              <div><span className="text-muted-foreground">Target</span><div className="font-semibold">{fmtNum(targetBoardFeet || 0)} bf · {thickness || 0}"</div></div>
              <div><span className="text-muted-foreground">Schedule</span><div className="font-semibold">{scheduledDate && !Number.isNaN(scheduledDate.getTime()) ? scheduledDate.toLocaleString() : "Choose date and time"}</div></div>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Customer">
              <Select value={customerId} onValueChange={handleCustomerChange}>
                <SelectTrigger><SelectValue placeholder="Choose a customer" /></SelectTrigger>
                <SelectContent>{state.customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>{customer.name}</SelectItem>
                ))}</SelectContent>
              </Select>
            </FormField>
            <FormField label="Foam product">
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger><SelectValue placeholder="Choose a product" /></SelectTrigger>
                <SelectContent>{state.products.map((item) => (
                  <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                ))}</SelectContent>
              </Select>
            </FormField>
            <FormField label="Job site address">
              <Input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street address" />
            </FormField>
            <FormField label="City / state">
              <Input value={city} onChange={(event) => setCity(event.target.value)} placeholder="City, ST" />
            </FormField>
          </div>

          <FormField label="Work scope">
            <Textarea value={scope} onChange={(event) => setScope(event.target.value)} rows={3} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Primary thickness (in)">
              <Input type="number" min="0.1" step="0.1" value={thickness} onChange={(event) => setThickness(Number(event.target.value))} />
            </FormField>
            <FormField label="Target board feet">
              <Input type="number" min="1" step="1" value={targetBoardFeet} onChange={(event) => setTargetBoardFeet(Number(event.target.value))} />
            </FormField>
            <FormField label="Quoted price ($)">
              <Input type="number" min="0" step="0.01" value={quotedPrice} onChange={(event) => setQuotedPrice(Number(event.target.value))} />
            </FormField>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Schedule date and time">
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" type="datetime-local" value={scheduledLocal} onChange={(event) => setScheduledLocal(event.target.value)} />
              </div>
            </FormField>
            <FormField label="Crew assignment">
              <div className="max-h-36 space-y-2 overflow-y-auto rounded-md border border-border/60 p-3">
                {state.crew.filter((member) => member.active).map((member) => (
                  <label key={member.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={crewIds.includes(member.id)}
                      onCheckedChange={(checked) => setCrewIds((current) =>
                        checked ? [...current, member.id] : current.filter((id) => id !== member.id),
                      )}
                    />
                    <span>{member.name}<span className="ml-1 text-xs text-muted-foreground">· {member.role}</span></span>
                  </label>
                ))}
                {state.crew.every((member) => !member.active) && <div className="text-xs text-muted-foreground">No active crew members. The job will be unassigned.</div>}
              </div>
              {crewIds.length === 0 && state.crew.some((member) => member.active) && (
                <div className="text-[11px] text-muted-foreground">No crew selected; this job will remain unassigned.</div>
              )}
            </FormField>
          </div>

          <FormField label="Job notes (optional)">
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} placeholder="Access instructions, customer preferences, or scheduling notes" />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="gradient-primary text-primary-foreground font-bold">
              <ArrowRightLeft className="h-4 w-4" /> Confirm & create job
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function splitCustomerAddress(value?: string) {
  const address = value?.trim() ?? "";
  const firstComma = address.indexOf(",");
  return firstComma < 0
    ? { address, city: "" }
    : { address: address.slice(0, firstComma).trim(), city: address.slice(firstComma + 1).trim() };
}

function defaultScheduleInput() {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(8, 0, 0, 0);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function nextJobCode(jobs: Job[]) {
  const highest = jobs.reduce((max, job) => {
    const match = /^JOB-(\d+)$/.exec(job.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 1049);
  return `JOB-${highest + 1}`;
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}

function NewEstimateSheet({ onCreate }: { onCreate: (e: Estimate, compose: boolean) => void }) {
  const { state } = useStore();
  const hasCustomers = state.customers.length > 0;
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");

  const [areas, setAreas] = useState([{ name: "Main area", lengthFt: 40, widthFt: 30, thicknessIn: 2 }]);
  const [labor, setLabor] = useState(0.35);
  const [overhead, setOverhead] = useState(10);
  const [margin, setMargin] = useState(22);
  const [tax, setTax] = useState(9.45);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState<{ assumptions: string; warnings: string[] } | null>(null);
  const runDraft = useServerFn(draftEstimate);

  async function handleDraft() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const draft = await runDraft({ data: { description: aiPrompt.trim() } });
      const match = state.products.find((p) => p.type === draft.foamType) ?? state.products[0];
      setProductId(match.id);
      setAreas(draft.areas.map((a) => ({ name: a.name, lengthFt: a.lengthFt, widthFt: a.widthFt, thicknessIn: a.thicknessIn })));
      setLabor(draft.laborRatePerBf);
      setOverhead(draft.overheadPct);
      setMargin(draft.marginPct);
      setTax(draft.taxPct);
      setAiNotes({ assumptions: draft.assumptions, warnings: draft.warnings });
      toast.success("Estimate drafted — review and adjust");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI draft failed");
    } finally {
      setAiLoading(false);
    }
  }

  const areaRows = areas.map((a) => ({ ...a, bf: boardFeet(a.lengthFt, a.widthFt, a.thicknessIn) }));
  const bf = areaRows.reduce((s, a) => s + a.bf, 0);
  const product = state.products.find((p) => p.id === productId) ?? state.products[0];
  const bfPerSet = product?.theoreticalBfPerSet ?? 4000;
  const costPerSet = product?.costPerSet ?? 0;
  const sets = bfPerSet > 0 ? bf / bfPerSet : 0;
  const materialCost = sets * costPerSet;
  const materialPerBf = bf > 0 ? materialCost / bf : 0;
  const laborCost = bf * labor;
  const subtotal = materialCost + laborCost;
  const overheadAmt = subtotal * (overhead / 100);
  const withOverhead = subtotal + overheadAmt;
  const withMargin = margin < 100 ? withOverhead / (1 - margin / 100) : withOverhead;
  const marginAmt = withMargin - withOverhead;
  const taxAmt = withMargin * (tax / 100);
  const total = withMargin + taxAmt;
  const pctOfTotal = (n: number) => total > 0 ? `${((n / total) * 100).toFixed(1)}%` : "—";


  return (
    <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-4 sm:p-6">
      <SheetHeader className="p-0"><SheetTitle>New Estimate</SheetTitle></SheetHeader>
      <div className="pt-4 space-y-4">
        <Card className="p-3 border-primary/40 bg-primary/5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Foam Guru Estimate AI
          </div>
          <Textarea
            rows={3}
            placeholder="Describe the job — e.g. '1,800 sqft attic in Lafayette, closed-cell 2 inch, plus 240 lf of rim joists at 3 inch'."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="text-[11px] text-muted-foreground">AI fills areas, foam type, labor, margin & tax.</div>
            <Button size="sm" onClick={handleDraft} disabled={aiLoading || !aiPrompt.trim()} className="gradient-primary text-primary-foreground font-bold w-full sm:w-auto">
              {aiLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Drafting</> : <><Sparkles className="h-3.5 w-3.5" /> Draft with AI</>}
            </Button>
          </div>

          {aiNotes && (
            <div className="pt-2 border-t border-primary/20 space-y-1.5">
              <div className="text-[11px] text-muted-foreground leading-snug">{aiNotes.assumptions}</div>
              {aiNotes.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-500">
                  <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" /><span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="grid gap-1.5"><Label className="text-xs">Customer</Label>
          {hasCustomers ? (
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          ) : (
            <div className="text-xs text-muted-foreground p-2 rounded-md border border-dashed border-border/60">Add a customer on the Customers page first.</div>
          )}
        </div>

        <div className="grid gap-1.5"><Label className="text-xs">Foam product</Label>
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{state.products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2"><Label className="text-xs">Areas</Label>
            <Button size="sm" variant="ghost" onClick={() => setAreas((a) => [...a, { name: `Area ${a.length + 1}`, lengthFt: 20, widthFt: 20, thicknessIn: 2 }])}><Plus className="h-3.5 w-3.5" /> Add</Button>
          </div>
          <div className="space-y-3">
            {areas.map((a, i) => (
              <div key={i} className="rounded-lg border border-border/50 p-2 space-y-2">
                <div className="flex items-center gap-2">
                  <Input value={a.name} placeholder="Area name" onChange={(e) => setAreas((arr) => arr.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                  <Button size="icon" variant="ghost" className="shrink-0" onClick={() => setAreas((arr) => arr.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div><Label className="text-[10px] text-muted-foreground">Length ft</Label><Input type="number" value={a.lengthFt} onChange={(e) => setAreas((arr) => arr.map((x, j) => j === i ? { ...x, lengthFt: +e.target.value } : x))} /></div>
                  <div><Label className="text-[10px] text-muted-foreground">Width ft</Label><Input type="number" value={a.widthFt} onChange={(e) => setAreas((arr) => arr.map((x, j) => j === i ? { ...x, widthFt: +e.target.value } : x))} /></div>
                  <div><Label className="text-[10px] text-muted-foreground">Thick in</Label><Input type="number" value={a.thicknessIn} onChange={(e) => setAreas((arr) => arr.map((x, j) => j === i ? { ...x, thicknessIn: +e.target.value } : x))} /></div>
                </div>
              </div>
            ))}
            <div className="text-[11px] text-muted-foreground">L (ft) × W (ft) × T (in) → board feet</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <NumF label="Labor $/bf" v={labor} step={0.05} onChange={setLabor} />
          <NumF label="OH %" v={overhead} onChange={setOverhead} />
          <NumF label="Margin %" v={margin} onChange={setMargin} />
          <NumF label="Tax %" v={tax} step={0.01} onChange={setTax} />
        </div>


        <Card className="p-4 border-primary/40 bg-primary/5 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-primary">Calculation Audit</div>

          {/* Per-area board feet */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">1. Board feet · L × W × T</div>
            <div className="space-y-0.5 text-xs font-mono">
              {areaRows.map((a, i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-muted-foreground truncate pr-2">{a.name}: {a.lengthFt}×{a.widthFt}×{a.thicknessIn}"</span>
                  <span>{fmtNum(a.bf)} bf</span>
                </div>
              ))}
              <div className="flex justify-between font-bold pt-1 border-t border-primary/20">
                <span>Total board feet</span><span>{fmtNum(bf)} bf</span>
              </div>
            </div>
          </div>

          {/* Materials */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">2. Materials</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k={`${product?.name ?? "—"} · ${fmtNum(bfPerSet)} bf/set`} v={`${fmtMoney(costPerSet)}/set`} />
              <Row k={`Sets = ${fmtNum(bf)} ÷ ${fmtNum(bfPerSet)}`} v={sets.toFixed(2)} />
              <Row k={`Material = ${sets.toFixed(2)} × ${fmtMoney(costPerSet)}`} v={fmtMoney(materialCost)} />
              <div className="text-[10px] text-muted-foreground pl-1">≈ {fmtMoney(materialPerBf)}/bf · no waste factor applied</div>
            </div>
          </div>

          {/* Labor */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">3. Labor</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k={`${fmtNum(bf)} bf × ${fmtMoney(labor)}/bf`} v={fmtMoney(laborCost)} />
              <div className="text-[10px] text-muted-foreground pl-1">crew burden loaded into $/bf rate</div>
            </div>
          </div>

          {/* Overhead */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">4. Overhead ({overhead}% of direct cost)</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k="Direct cost (mat + labor)" v={fmtMoney(subtotal)} />
              <Row k={`× ${overhead}%`} v={fmtMoney(overheadAmt)} />
              <Row k="Loaded cost" v={fmtMoney(withOverhead)} />
            </div>
          </div>

          {/* Margin */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">5. Margin ({margin}% gross, markup method)</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k={`Price = ${fmtMoney(withOverhead)} ÷ (1 − ${(margin/100).toFixed(2)})`} v={fmtMoney(withMargin)} />
              <Row k="Margin $" v={fmtMoney(marginAmt)} />
              <div className="text-[10px] text-muted-foreground pl-1">divisor method → true gross margin, not markup</div>
            </div>
          </div>

          {/* Tax */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">6. Tax ({tax}%)</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k={`${fmtMoney(withMargin)} × ${tax}%`} v={fmtMoney(taxAmt)} />
            </div>
          </div>

          {/* Totals + share */}
          <div className="pt-2 border-t border-primary/30 space-y-1 text-xs font-mono">
            <div className="flex justify-between text-muted-foreground"><span>Material share</span><span>{pctOfTotal(materialCost)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Labor share</span><span>{pctOfTotal(laborCost)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Overhead share</span><span>{pctOfTotal(overheadAmt)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Margin share</span><span>{pctOfTotal(marginAmt)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Tax share</span><span>{pctOfTotal(taxAmt)}</span></div>
            <div className="flex justify-between font-black text-lg text-foreground pt-2 border-t border-primary/20">
              <span>Total</span><span className="text-primary">{fmtMoney(total)}</span>
            </div>
            <div className="text-[10px] text-muted-foreground">${(total / Math.max(bf, 1)).toFixed(2)}/bf all-in</div>
          </div>
        </Card>
      </div>
      <SheetFooter className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => onCreate(makeEstimate("draft"), false)}>Save draft</Button>
        <Button className="gradient-primary text-primary-foreground font-bold" onClick={() => onCreate(makeEstimate("draft"), true)}><Send className="h-4 w-4" /> Compose email</Button>
      </SheetFooter>
    </SheetContent>
  );

  function makeEstimate(status: Estimate["status"]): Estimate {
    return {
      id: `es-${Date.now()}`,
      code: `EST-${2213 + Math.floor(Math.random() * 900)}`,
      customerId, productId,
      createdAt: new Date().toISOString(),
      status, areas,
      laborRatePerBf: labor, overheadPct: overhead, marginPct: margin, taxPct: tax,
      total: Math.round(total),
    };
  }
}

function composeEstimateEmail(estimate: Estimate, email?: string) {
  if (!email) return toast.error("Add an email address to this customer before composing an estimate.");
  const subject = `Foam Guru estimate ${estimate.code}`;
  const body = [
    `Hello,`,
    ``,
    `Please review estimate ${estimate.code}.`,
    ...estimate.areas.map((area) => `${area.name}: ${area.lengthFt} ft × ${area.widthFt} ft × ${area.thicknessIn} in`),
    ``,
    `Total: $${estimate.total.toFixed(2)}`,
    ``,
    `Thank you.`,
  ].join("\r\n");
  window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  toast("Email draft opened. Send it in your email app, then mark the estimate sent.");
}

function NumF({ label, v, onChange, step = 1 }: { label: string; v: number; onChange: (n: number) => void; step?: number }) {
  return <div className="grid gap-1"><Label className="text-[10px] uppercase tracking-wider">{label}</Label><Input type="number" step={step} value={v} onChange={(e) => onChange(+e.target.value)} /></div>;
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-semibold">{v}</span></div>;
}
