import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import {
  DEFAULT_FINANCIALS, financialsOf, fmtMoney, jobFees, suggestedOverheadPct,
  type CompanyFinancials,
} from "@/lib/calc";
import { toast } from "sonner";
import { DollarSign, Percent, Truck, Package, Target } from "lucide-react";

function Num({
  label, value, onChange, step = 1, prefix, suffix,
}: {
  label: string; value: number; onChange: (v: number) => void;
  step?: number; prefix?: string; suffix?: string;
}) {
  return (
    <div className="grid gap-1">
      <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="relative">
        {prefix && <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{prefix}</span>}
        <Input
          type="number"
          inputMode="decimal"
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(e.target.value === "" ? 0 : +e.target.value)}
          className={prefix ? "pl-5" : suffix ? "pr-7" : undefined}
        />
        {suffix && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}

export function FinancialsSettings() {
  const { state, set } = useStore();
  const f = financialsOf(state.settings?.financials);

  const patch = (p: Partial<CompanyFinancials>) =>
    set((s) => ({
      ...s,
      settings: { ...s.settings, financials: { ...financialsOf(s.settings?.financials), ...p } },
    }));

  const suggested = suggestedOverheadPct(f);

  return (
    <div className="space-y-5">
      <Card className="p-5 border-primary/40 bg-primary/5">
        <div className="flex items-center gap-2 mb-1">
          <DollarSign className="h-4 w-4 text-primary" />
          <h3 className="font-bold">Financials</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Owner-only. Every calculator — Easy Bid, New Estimate, the AI assistant, and the Profit
          tracker — pulls its defaults from these numbers.
        </p>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3 flex items-center gap-2"><Percent className="h-4 w-4 text-primary" /> Pricing defaults</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Num label="Labor closed-cell $/bf" value={f.laborPerBfClosed} step={0.01} prefix="$" onChange={(v) => patch({ laborPerBfClosed: v })} />
          <Num label="Labor open-cell $/bf" value={f.laborPerBfOpen} step={0.01} prefix="$" onChange={(v) => patch({ laborPerBfOpen: v })} />
          <Num label="Overhead" value={f.overheadPct} step={0.5} suffix="%" onChange={(v) => patch({ overheadPct: v })} />
          <Num label="Target margin" value={f.marginPct} step={0.5} suffix="%" onChange={(v) => patch({ marginPct: v })} />
          <Num label="Sales tax" value={f.taxPct} step={0.01} suffix="%" onChange={(v) => patch({ taxPct: v })} />
          <Num label="Minimum job charge" value={f.minimumJobCharge} step={50} prefix="$" onChange={(v) => patch({ minimumJobCharge: v })} />
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-1">Overhead builder</h3>
        <p className="text-xs text-muted-foreground mb-3">Enter your real monthly numbers and we'll suggest an overhead %.</p>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Monthly fixed overhead" value={f.monthlyOverhead} step={100} prefix="$" onChange={(v) => patch({ monthlyOverhead: v })} />
          <Num label="Avg monthly revenue" value={f.avgMonthlyRevenue} step={500} prefix="$" onChange={(v) => patch({ avgMonthlyRevenue: v })} />
        </div>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-surface-2 border border-border/50 p-3">
          <div className="text-xs">
            {suggested === null
              ? "Fill both fields to see a suggested overhead %."
              : <>Suggested overhead: <span className="font-bold text-primary">{suggested.toFixed(1)}%</span> ({fmtMoney(f.monthlyOverhead)} ÷ {fmtMoney(f.avgMonthlyRevenue)})</>}
          </div>
          <Button
            size="sm" variant="outline" disabled={suggested === null}
            onClick={() => { if (suggested !== null) { patch({ overheadPct: +suggested.toFixed(1) }); toast.success("Overhead % updated"); } }}
          >
            Apply
          </Button>
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3">Crew & payroll cost</h3>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Burdened crew $/hr" value={f.crewCostPerHour} step={1} prefix="$" onChange={(v) => patch({ crewCostPerHour: v })} />
          <Num label="Payroll burden" value={f.payrollBurdenPct} step={0.5} suffix="%" onChange={(v) => patch({ payrollBurdenPct: v })} />
        </div>
        <p className="text-[11px] text-muted-foreground mt-2">Payroll burden (taxes, comp, insurance) is added on top of labor cost in the profit tracker.</p>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3 flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /> Truck & per-job costs</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Num label="Fuel $/gal" value={f.fuelPerGal} step={0.1} prefix="$" onChange={(v) => patch({ fuelPerGal: v })} />
          <Num label="Gal per job" value={f.fuelGalPerJob} step={1} onChange={(v) => patch({ fuelGalPerJob: v })} />
          <Num label="Equipment allowance" value={f.equipmentAllowancePerJob} step={10} prefix="$" onChange={(v) => patch({ equipmentAllowancePerJob: v })} />
          <Num label="Mobilization fee" value={f.mobilizationFee} step={25} prefix="$" onChange={(v) => patch({ mobilizationFee: v })} />
        </div>
        <div className="mt-3 text-xs text-muted-foreground">
          Fixed per-job direct cost applied to every bid: <span className="font-bold text-foreground">{fmtMoney(jobFees(f))}</span>
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3 flex items-center gap-2"><Package className="h-4 w-4 text-primary" /> Material costs</h3>
        <div className="space-y-3">
          {state.products.length === 0 && (
            <div className="text-xs text-muted-foreground">No foam products yet — add one from the Materials page.</div>
          )}
          {state.products.map((p) => (
            <div key={p.id} className="rounded-lg border border-border/50 p-3 bg-surface-2">
              <div className="font-semibold text-sm">{p.name}</div>
              <div className="text-[11px] text-muted-foreground mb-2">{p.manufacturer} · {p.type}</div>
              <div className="grid grid-cols-2 gap-3">
                <Num
                  label="Cost per set" value={p.costPerSet} step={25} prefix="$"
                  onChange={(v) => set((s) => ({ ...s, products: s.products.map((x) => x.id === p.id ? { ...x, costPerSet: v } : x) }))}
                />
                <Num
                  label="Board feet per set" value={p.theoreticalBfPerSet} step={100}
                  onChange={(v) => set((s) => ({ ...s, products: s.products.map((x) => x.id === p.id ? { ...x, theoreticalBfPerSet: v } : x) }))}
                />
              </div>
              <div className="text-[11px] text-muted-foreground mt-2 font-mono">
                ≈ ${(p.theoreticalBfPerSet > 0 ? p.costPerSet / p.theoreticalBfPerSet : 0).toFixed(3)}/bf material
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3 flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Goals</h3>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Monthly profit target" value={f.monthlyProfitTarget} step={1000} prefix="$" onChange={(v) => patch({ monthlyProfitTarget: v })} />
        </div>
        <Button
          size="sm" variant="outline" className="mt-4"
          onClick={() => { patch(DEFAULT_FINANCIALS); toast("Financial defaults restored"); }}
        >
          Restore defaults
        </Button>
      </Card>
    </div>
  );
}
