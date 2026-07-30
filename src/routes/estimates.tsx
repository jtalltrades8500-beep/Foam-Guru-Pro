import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useStore, useFinancials } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { Plus, Trash2, Send, ArrowRightLeft, Sparkles, Loader2, AlertTriangle, Triangle, Calculator } from "lucide-react";
import { boardFeet, fmtMoney, fmtNum, gableAreaSqFt, priceEstimate, laborRateFor, jobFees, applyMinimum } from "@/lib/calc";
import { toast } from "sonner";
import type { Estimate } from "@/lib/seed";
import { draftEstimate } from "@/lib/estimate-ai.functions";

export const Route = createFileRoute("/estimates")({
  head: () => ({ meta: [{ title: "Estimates — Foam Guru" }] }),
  component: () => (<OwnerOnly><EstimatesPage /></OwnerOnly>),
});

function EstimatesPage() {
  const { state, set } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Estimates"
        subtitle="Quote fast. Approve to job in one click."
        actions={
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button size="sm" className="gradient-primary text-primary-foreground font-bold"><Plus className="h-4 w-4" /> New Estimate</Button></SheetTrigger>
            <NewEstimateSheet onCreate={(e) => { set((s) => ({ ...s, estimates: [e, ...s.estimates] })); setOpen(false); toast.success(`${e.code} created`); }} />
          </Sheet>
        }
      />

      <EasyBid />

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
                  {e.status === "sent" && <Button size="sm" variant="ghost" onClick={() => { set((s) => ({ ...s, estimates: s.estimates.map((x) => x.id === e.id ? { ...x, status: "viewed" } : x) })); toast("Marked viewed"); }}>Mark viewed</Button>}
                  {(e.status === "sent" || e.status === "viewed" || e.status === "draft") && (
                    <Button size="sm" variant="outline" onClick={() => { set((s) => ({ ...s, estimates: s.estimates.map((x) => x.id === e.id ? { ...x, status: "approved" } : x) })); toast.success("Approved"); }}>Approve</Button>
                  )}
                  {e.status === "approved" && (
                    <Button size="sm" className="gradient-primary text-primary-foreground font-bold" onClick={() => {
                      set((s) => ({
                        ...s,
                        jobs: [{
                          id: `j-${Date.now()}`,
                          code: `JOB-${1100 + Math.floor(Math.random() * 900)}`,
                          customerId: e.customerId, productId: e.productId, address: "TBD", city: "Lafayette, LA",
                          scope: e.areas.map((a) => `${a.name} ${a.lengthFt}×${a.widthFt} @ ${a.thicknessIn}"`).join(", "),
                          foamType: state.products.find((p) => p.id === e.productId)?.type ?? "closed-cell",
                          targetThicknessIn: e.areas[0]?.thicknessIn ?? 2,
                          targetBoardFeet: bf, quotedPrice: e.total, status: "scheduled",
                          scheduledFor: new Date(Date.now() + 3 * 86400000).toISOString(),
                          crewIds: [s.crew[0]?.id].filter(Boolean) as string[],
                        }, ...s.jobs],
                      }));
                      toast.success("Converted to job");
                    }}><ArrowRightLeft className="h-3.5 w-3.5" /> To Job</Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function NewEstimateSheet({ onCreate }: { onCreate: (e: Estimate) => void }) {
  const { state } = useStore();
  const fin = useFinancials();
  const hasCustomers = state.customers.length > 0;
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");

  const [areas, setAreas] = useState([{ name: "Main area", lengthFt: 40, widthFt: 30, thicknessIn: 2 }]);
  const [labor, setLabor] = useState(() => laborRateFor(fin, state.products[0]?.type));
  const [overhead, setOverhead] = useState(fin.overheadPct);
  const [margin, setMargin] = useState(fin.marginPct);
  const [tax, setTax] = useState(fin.taxPct);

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
  const fees = jobFees(fin);
  const subtotal = materialCost + laborCost + fees;
  const overheadAmt = subtotal * (overhead / 100);
  const withOverhead = subtotal + overheadAmt;
  const withMargin = margin < 100 ? withOverhead / (1 - margin / 100) : withOverhead;
  const marginAmt = withMargin - withOverhead;
  const taxAmt = withMargin * (tax / 100);
  const rawTotal = withMargin + taxAmt;
  const total = applyMinimum(rawTotal, fin);
  const minimumApplied = total > rawTotal;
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
            <GableCalculator onAdd={(area) => setAreas((arr) => [...arr, area])} />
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
              <div className="text-[10px] text-muted-foreground pl-1">
                rate from company default {fmtMoney(laborRateFor(fin, product?.type))}/bf ({product?.type ?? "closed-cell"})
              </div>
            </div>
          </div>

          {/* Per-job fees */}
          {fees > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">3b. Per-job costs</div>
              <div className="space-y-0.5 text-xs font-mono">
                <Row k="Mobilization" v={fmtMoney(fin.mobilizationFee)} />
                <Row k={`Fuel ${fin.fuelGalPerJob} gal × ${fmtMoney(fin.fuelPerGal)}`} v={fmtMoney(fin.fuelPerGal * fin.fuelGalPerJob)} />
                <Row k="Equipment allowance" v={fmtMoney(fin.equipmentAllowancePerJob)} />
                <div className="text-[10px] text-muted-foreground pl-1">from Settings → Financials</div>
              </div>
            </div>
          )}

          {/* Overhead */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">4. Overhead ({overhead}% of direct cost)</div>
            <div className="space-y-0.5 text-xs font-mono">
              <Row k="Direct cost (mat + labor + job costs)" v={fmtMoney(subtotal)} />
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

          {minimumApplied && (
            <div className="text-[10px] text-primary font-mono">
              Minimum job charge {fmtMoney(fin.minimumJobCharge)} applied (calculated {fmtMoney(rawTotal)})
            </div>
          )}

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
        <Button variant="outline" onClick={() => onCreate(makeEstimate("draft"))}>Save draft</Button>
        <Button className="gradient-primary text-primary-foreground font-bold" onClick={() => onCreate(makeEstimate("sent"))}><Send className="h-4 w-4" /> Send</Button>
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

function NumF({ label, v, onChange, step = 1 }: { label: string; v: number; onChange: (n: number) => void; step?: number }) {
  return <div className="grid gap-1"><Label className="text-[10px] uppercase tracking-wider">{label}</Label><Input type="number" step={step} value={v} onChange={(e) => onChange(+e.target.value)} /></div>;
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-semibold">{v}</span></div>;
}

type AreaInput = { name: string; lengthFt: number; widthFt: number; thicknessIn: number };

function GableCalculator({ onAdd }: { onAdd: (a: AreaInput) => void }) {
  const [open, setOpen] = useState(false);
  const [base, setBase] = useState(24);
  const [peak, setPeak] = useState(8);
  const [count, setCount] = useState(2);
  const [thick, setThick] = useState(2);
  const sqft = gableAreaSqFt(base, peak, count);
  const bf = sqft * thick;

  return (
    <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-2 space-y-2">
      <button type="button" className="flex w-full items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary" onClick={() => setOpen((o) => !o)}>
        <Triangle className="h-3.5 w-3.5" /> Gable calculator {open ? "−" : "+"}
      </button>
      {open && (
        <>
          <div className="grid grid-cols-4 gap-2">
            <div><Label className="text-[10px] text-muted-foreground">Base ft</Label><Input type="number" value={base} onChange={(e) => setBase(+e.target.value)} /></div>
            <div><Label className="text-[10px] text-muted-foreground">Peak ft</Label><Input type="number" value={peak} onChange={(e) => setPeak(+e.target.value)} /></div>
            <div><Label className="text-[10px] text-muted-foreground"># gables</Label><Input type="number" value={count} onChange={(e) => setCount(+e.target.value)} /></div>
            <div><Label className="text-[10px] text-muted-foreground">Thick in</Label><Input type="number" value={thick} onChange={(e) => setThick(+e.target.value)} /></div>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground">
            ½ × {base} × {peak} × {count} = {fmtNum(sqft, 1)} sq ft → {fmtNum(bf)} bf
          </div>
          <Button size="sm" variant="outline" className="w-full" disabled={sqft <= 0}
            onClick={() => { onAdd({ name: `Gable ends ×${count}`, lengthFt: +sqft.toFixed(2), widthFt: 1, thicknessIn: thick }); toast.success("Gable added to areas"); }}>
            <Plus className="h-3.5 w-3.5" /> Add as area
          </Button>
        </>
      )}
    </div>
  );
}

function EasyBid() {
  const { state } = useStore();
  const fin = useFinancials();
  const [sqft, setSqft] = useState(1800);
  const [thick, setThick] = useState(2);
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");
  const [labor, setLabor] = useState(() => laborRateFor(fin, state.products[0]?.type));
  const [overhead, setOverhead] = useState(fin.overheadPct);
  const [margin, setMargin] = useState(fin.marginPct);
  const [tax, setTax] = useState(fin.taxPct);

  const [spread, setSpread] = useState(8);

  const product = state.products.find((p) => p.id === productId) ?? state.products[0];
  const bf = Math.max(0, sqft) * Math.max(0, thick);
  const priceAt = (m: number) => priceEstimate({
    boardFeet: bf,
    bfPerSet: product?.theoreticalBfPerSet ?? 4000,
    costPerSet: product?.costPerSet ?? 0,
    laborPerBf: labor, overheadPct: overhead, marginPct: Math.min(95, Math.max(0, m)), taxPct: tax,
    feesPerJob: jobFees(fin), minimumTotal: fin.minimumJobCharge,
  });
  const r = priceAt(margin);
  const tiers = [
    { key: "low", label: "Low", note: "competitive", m: margin - spread, cls: "text-muted-foreground" },
    { key: "med", label: "Target", note: "recommended", m: margin, cls: "text-primary" },
    { key: "high", label: "High", note: "premium / tight access", m: margin + spread, cls: "text-ready" },
  ].map((t) => ({ ...t, r: priceAt(t.m) }));

  return (
    <Card className="p-4 border-primary/40 bg-primary/5 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
        <Calculator className="h-3.5 w-3.5" /> Easy Bid — square feet in, price out
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <NumF label="Total sq ft" v={sqft} onChange={setSqft} />
        <NumF label="Depth in" v={thick} step={0.5} onChange={setThick} />
        <div className="grid gap-1 col-span-2">
          <Label className="text-[10px] uppercase tracking-wider">Product</Label>
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger><SelectValue placeholder="Select foam" /></SelectTrigger>
            <SelectContent>{state.products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <NumF label="Labor $/bf" v={labor} step={0.05} onChange={setLabor} />
        <NumF label="OH %" v={overhead} onChange={setOverhead} />
        <NumF label="Margin %" v={margin} onChange={setMargin} />
        <NumF label="Tax %" v={tax} step={0.01} onChange={setTax} />
        <NumF label="Spread ±%" v={spread} onChange={setSpread} />
      </div>

      {/* Three-tier bid range */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-primary/30">
        {tiers.map((t) => (
          <div
            key={t.key}
            className={`rounded-lg border p-2 text-center ${t.key === "med" ? "border-primary/60 bg-primary/10" : "border-border/50 bg-surface-2"}`}
          >
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{t.label}</div>
            <div className={`text-lg sm:text-2xl font-black leading-tight ${t.cls}`}>{fmtMoney(t.r.total)}</div>
            <div className="text-[10px] text-muted-foreground font-mono">
              {Math.max(0, t.m).toFixed(0)}% margin
            </div>
            <div className="text-[10px] text-muted-foreground font-mono">
              ${(t.r.total / Math.max(sqft, 1)).toFixed(2)}/sq ft
            </div>
            <div className="text-[9px] text-muted-foreground mt-0.5">{t.note}</div>
          </div>
        ))}
      </div>

      <div className="space-y-0.5 text-xs font-mono pt-2 border-t border-primary/20">
        <Row k={`Board feet = ${fmtNum(sqft)} sq ft × ${thick}"`} v={`${fmtNum(bf)} bf`} />
        <Row k={`Sets (${fmtNum(product?.theoreticalBfPerSet ?? 0)} bf/set)`} v={r.sets.toFixed(2)} />
        <Row k="Material" v={fmtMoney(r.materialCost)} />
        <Row k="Labor" v={fmtMoney(r.laborCost)} />
        {r.fees > 0 && <Row k="Mobilization + fuel + equipment" v={fmtMoney(r.fees)} />}
        <Row k={`Overhead ${overhead}%`} v={fmtMoney(r.overheadAmt)} />
        <Row k={`Margin ${margin}% (target)`} v={fmtMoney(r.marginAmt)} />
        <Row k={`Tax ${tax}%`} v={fmtMoney(r.taxAmt)} />
        <Row k="Break-even (loaded cost)" v={fmtMoney(r.withOverhead)} />
        {r.minimumApplied && <div className="text-[10px] text-primary">Minimum job charge {fmtMoney(fin.minimumJobCharge)} applied</div>}
        <div className="text-[10px] text-muted-foreground pt-1">
          Low / Target / High only change the margin ({Math.max(0, margin - spread).toFixed(0)}% / {margin}% / {(margin + spread).toFixed(0)}%). Costs are identical in all three.
        </div>
      </div>
    </Card>
  );
}
