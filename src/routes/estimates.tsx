import { createFileRoute, Link } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Plus,
  Trash2,
  Send,
  ArrowRightLeft,
  Sparkles,
  Loader2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Ruler,
  Calculator,
  Car,
  ClipboardCheck,
  Printer,
} from "lucide-react";
import {
  areaBoardFeet,
  areaSquareFeet,
  describeEstimateArea,
  fmtMoney,
  fmtNum,
} from "@/lib/calc";
import { toast } from "sonner";
import type { Estimate, EstimateArea } from "@/lib/seed";
import { draftEstimate } from "@/lib/estimate-ai.functions";

export const Route = createFileRoute("/estimates")({
  head: () => ({ meta: [{ title: "Estimates — Foam Guru" }] }),
  component: () => (
    <OwnerOnly>
      <EstimatesPage />
    </OwnerOnly>
  ),
});

function EstimatesPage() {
  const { state, set } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Estimates"
        subtitle="Measure, price, and protect your margin in one guided bid."
        actions={
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                size="sm"
                className="gradient-primary text-primary-foreground font-bold"
              >
                <Plus className="h-4 w-4" /> New Estimate
              </Button>
            </SheetTrigger>
            <NewEstimateSheet
              onCreate={(e) => {
                set((s) => ({ ...s, estimates: [e, ...s.estimates] }));
                setOpen(false);
                toast.success(`${e.code} created`);
              }}
            />
          </Sheet>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.estimates.map((e) => {
          const c = state.customers.find(
            (customer) => customer.id === e.customerId,
          );
          const p = state.products.find(
            (product) => product.id === e.productId,
          );
          const bf = e.areas.reduce(
            (sum, area) => sum + areaBoardFeet(area),
            0,
          );
          const sqft = e.areas.reduce(
            (sum, area) => sum + areaSquareFeet(area),
            0,
          );
          return (
            <Card key={e.id} className="p-4 border-border/50">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">{e.code}</div>
                  <div className="font-bold truncate">{c?.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p?.name} · {fmtNum(sqft)} sq ft · {fmtNum(bf)} bf
                  </div>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Customer total
                  </div>
                  <div className="text-xl font-black">{fmtMoney(e.total)}</div>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    asChild
                    title="Customer quote"
                  >
                    <Link
                      to="/print/estimate/$id"
                      params={{ id: e.id }}
                      target="_blank"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {e.status === "sent" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        set((s) => ({
                          ...s,
                          estimates: s.estimates.map((x) =>
                            x.id === e.id ? { ...x, status: "viewed" } : x,
                          ),
                        }));
                        toast("Marked viewed");
                      }}
                    >
                      Mark viewed
                    </Button>
                  )}
                  {(e.status === "sent" ||
                    e.status === "viewed" ||
                    e.status === "draft") && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        set((s) => ({
                          ...s,
                          estimates: s.estimates.map((x) =>
                            x.id === e.id ? { ...x, status: "approved" } : x,
                          ),
                        }));
                        toast.success("Approved");
                      }}
                    >
                      Approve
                    </Button>
                  )}
                  {e.status === "approved" && (
                    <Button
                      size="sm"
                      className="gradient-primary text-primary-foreground font-bold"
                      onClick={() => {
                        set((s) => ({
                          ...s,
                          jobs: [
                            {
                              id: `j-${Date.now()}`,
                              code: `JOB-${1100 + Math.floor(Math.random() * 900)}`,
                              customerId: e.customerId,
                              productId: e.productId,
                              address: "TBD",
                              city: "Lafayette, LA",
                              scope: e.areas
                                .map(describeEstimateArea)
                                .join(", "),
                              foamType:
                                state.products.find(
                                  (product) => product.id === e.productId,
                                )?.type ?? "closed-cell",
                              targetThicknessIn: e.areas[0]?.thicknessIn ?? 2,
                              targetBoardFeet: bf,
                              quotedPrice: e.total,
                              status: "scheduled",
                              scheduledFor: new Date(
                                Date.now() + 3 * 86400000,
                              ).toISOString(),
                              crewIds: [s.crew[0]?.id].filter(
                                Boolean,
                              ) as string[],
                            },
                            ...s.jobs,
                          ],
                        }));
                        toast.success("Converted to job");
                      }}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" /> To Job
                    </Button>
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

type Step = 1 | 2 | 3 | 4;

const STEP_META: { step: Step; label: string; icon: typeof Ruler }[] = [
  { step: 1, label: "Job", icon: ClipboardCheck },
  { step: 2, label: "Measure", icon: Ruler },
  { step: 3, label: "Costs", icon: Car },
  { step: 4, label: "Review", icon: Calculator },
];

const blankArea = (index = 1): EstimateArea => ({
  name: index === 1 ? "Main area" : `Area ${index}`,
  shape: "rectangle",
  lengthFt: 40,
  widthFt: 30,
  riseFt: 10,
  quantity: 1,
  openingsSqFt: 0,
  thicknessIn: 2,
});

function NewEstimateSheet({ onCreate }: { onCreate: (e: Estimate) => void }) {
  const { state } = useStore();
  const hasCustomers = state.customers.length > 0;
  const [step, setStep] = useState<Step>(1);
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");
  const [areas, setAreas] = useState<EstimateArea[]>([blankArea()]);
  const [waste, setWaste] = useState(10);
  const [labor, setLabor] = useState(0.35);
  const [travelMiles, setTravelMiles] = useState(0);
  const [travelRate, setTravelRate] = useState(1.25);
  const [mobilization, setMobilization] = useState(0);
  const [prepHours, setPrepHours] = useState(0);
  const [prepRate, setPrepRate] = useState(85);
  const [otherCosts, setOtherCosts] = useState(0);
  const [overhead, setOverhead] = useState(10);
  const [margin, setMargin] = useState(22);
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(9.45);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState<{
    assumptions: string;
    warnings: string[];
  } | null>(null);
  const runDraft = useServerFn(draftEstimate);

  async function handleDraft() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const draft = await runDraft({ data: { description: aiPrompt.trim() } });
      const match =
        state.products.find((p) => p.type === draft.foamType) ??
        state.products[0];
      setProductId(match.id);
      setAreas(
        draft.areas.map((a, index) => ({
          ...blankArea(index + 1),
          name: a.name,
          lengthFt: a.lengthFt,
          widthFt: a.widthFt,
          thicknessIn: a.thicknessIn,
        })),
      );
      setLabor(draft.laborRatePerBf);
      setOverhead(draft.overheadPct);
      setMargin(draft.marginPct);
      setTax(draft.taxPct);
      setAiNotes({ assumptions: draft.assumptions, warnings: draft.warnings });
      toast.success("Estimate drafted — review and adjust");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "AI draft failed");
    } finally {
      setAiLoading(false);
    }
  }

  const areaRows = areas.map((area) => ({
    ...area,
    sqft: areaSquareFeet(area),
    bf: areaBoardFeet(area),
  }));
  const sqft = areaRows.reduce((sum, area) => sum + area.sqft, 0);
  const installedBf = areaRows.reduce((sum, area) => sum + area.bf, 0);
  const chemicalBf = installedBf * (1 + Math.max(0, waste) / 100);
  const product =
    state.products.find((p) => p.id === productId) ?? state.products[0];
  const bfPerSet = product?.theoreticalBfPerSet ?? 4000;
  const costPerSet = product?.costPerSet ?? 0;
  const sets = bfPerSet > 0 ? chemicalBf / bfPerSet : 0;
  const wholeSets = Math.ceil(sets);
  const materialCost = sets * costPerSet;
  const laborCost = installedBf * Math.max(0, labor);
  const travelCost =
    Math.max(0, travelMiles) * Math.max(0, travelRate) +
    Math.max(0, mobilization);
  const prepCost = Math.max(0, prepHours) * Math.max(0, prepRate);
  const directCost =
    materialCost + laborCost + travelCost + prepCost + Math.max(0, otherCosts);
  const overheadAmt = directCost * (Math.max(0, overhead) / 100);
  const loadedCost = directCost + overheadAmt;
  const safeMargin = Math.min(95, Math.max(0, margin));
  const targetPrice = loadedCost / (1 - safeMargin / 100);
  const discountAmt =
    targetPrice * (Math.min(100, Math.max(0, discount)) / 100);
  const priceBeforeTax = Math.max(0, targetPrice - discountAmt);
  const profitAmt = priceBeforeTax - loadedCost;
  const actualMargin =
    priceBeforeTax > 0 ? (profitAmt / priceBeforeTax) * 100 : 0;
  const taxAmt = priceBeforeTax * (Math.max(0, tax) / 100);
  const total = priceBeforeTax + taxAmt;
  const perBf = installedBf > 0 ? total / installedBf : 0;
  const pctOfTotal = (n: number) =>
    total > 0 ? `${((n / total) * 100).toFixed(1)}%` : "—";
  const measurementValid = installedBf > 0 && areas.length > 0;
  const pricingWarnings = [
    waste > 30
      ? "Waste is above 30%. Confirm access, substrate, and expected yield."
      : "",
    costPerSet <= 0
      ? "The selected product has no set cost. Material pricing is incomplete."
      : "",
    margin >= 95
      ? "Margin must stay below 95%. The calculation is capped at 95%."
      : "",
    discount > 0 && actualMargin < safeMargin
      ? `This discount lowers actual gross margin to ${actualMargin.toFixed(1)}%.`
      : "",
    !customerId ? "Choose a customer before saving." : "",
  ].filter(Boolean);

  const updateArea = <K extends keyof EstimateArea>(
    index: number,
    key: K,
    value: EstimateArea[K],
  ) => {
    setAreas((current) =>
      current.map((area, row) =>
        row === index ? { ...area, [key]: value } : area,
      ),
    );
  };

  return (
    <SheetContent className="w-full sm:max-w-2xl lg:max-w-3xl overflow-y-auto p-4 sm:p-6">
      <SheetHeader className="p-0">
        <SheetTitle>New Estimate</SheetTitle>
      </SheetHeader>

      <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-border/60 bg-background/30 p-1">
        {STEP_META.map(({ step: itemStep, label, icon: Icon }) => {
          const active = step === itemStep;
          const complete = step > itemStep;
          return (
            <button
              key={itemStep}
              type="button"
              onClick={() => setStep(itemStep)}
              className={`rounded-lg px-1 py-2 text-[10px] sm:text-xs font-bold transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : complete
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground"
              }`}
            >
              <Icon className="mx-auto mb-1 h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      <div className="py-4">
        {step === 1 && (
          <div className="space-y-4">
            <Card className="p-3 border-primary/40 bg-primary/5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Foam Guru Estimate AI
              </div>
              <Textarea
                rows={3}
                placeholder="Describe the job — for example: 1,800 sq ft attic at 2 inches closed cell, two 30 ft gables with 8 ft rise, 120 sq ft of openings."
                value={aiPrompt}
                onChange={(event) => setAiPrompt(event.target.value)}
              />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-[11px] text-muted-foreground">
                  AI starts the bid. You verify every measurement and cost.
                </div>
                <Button
                  size="sm"
                  onClick={handleDraft}
                  disabled={aiLoading || !aiPrompt.trim()}
                  className="gradient-primary text-primary-foreground font-bold w-full sm:w-auto"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Drafting
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> Draft with AI
                    </>
                  )}
                </Button>
              </div>
              {aiNotes && (
                <div className="pt-2 border-t border-primary/20 space-y-1.5">
                  <div className="text-[11px] text-muted-foreground leading-snug">
                    {aiNotes.assumptions}
                  </div>
                  {aiNotes.warnings.map((warning, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-1.5 text-[11px] text-caution"
                    >
                      <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label className="text-xs">Customer</Label>
                {hasCustomers ? (
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {state.customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="text-xs text-muted-foreground p-2 rounded-md border border-dashed border-border/60">
                    Add a customer on the Customers page first.
                  </div>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label className="text-xs">Foam product</Label>
                <Select value={productId} onValueChange={setProductId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card className="p-3 border-border/50">
              <div className="text-xs font-bold">{product?.name}</div>
              <div className="mt-1 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <span>{fmtNum(bfPerSet)} theoretical bf/set</span>
                <span className="text-right">{fmtMoney(costPerSet)}/set</span>
              </div>
            </Card>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">Job measurements</div>
                <div className="text-[11px] text-muted-foreground">
                  Rectangles and gable triangles roll into one board-foot total.
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setAreas((current) => [
                    ...current,
                    blankArea(current.length + 1),
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add area
              </Button>
            </div>

            {areas.map((area, index) => {
              const isGable = area.shape === "gable";
              return (
                <Card key={index} className="p-3 border-border/60 space-y-3">
                  <div className="grid grid-cols-[1fr_120px_auto] gap-2">
                    <Input
                      value={area.name}
                      placeholder="Area name"
                      onChange={(event) =>
                        updateArea(index, "name", event.target.value)
                      }
                    />
                    <Select
                      value={area.shape ?? "rectangle"}
                      onValueChange={(value) =>
                        updateArea(
                          index,
                          "shape",
                          value as EstimateArea["shape"],
                        )
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rectangle">Rectangle</SelectItem>
                        <SelectItem value="gable">Gable</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={areas.length === 1}
                      onClick={() =>
                        setAreas((current) =>
                          current.filter((_, row) => row !== index),
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <AreaNumber
                      label={isGable ? "Base width ft" : "Length ft"}
                      value={area.lengthFt}
                      onChange={(value) => updateArea(index, "lengthFt", value)}
                    />
                    {isGable ? (
                      <AreaNumber
                        label="Rise to peak ft"
                        value={area.riseFt ?? 0}
                        onChange={(value) => updateArea(index, "riseFt", value)}
                      />
                    ) : (
                      <AreaNumber
                        label="Height/width ft"
                        value={area.widthFt}
                        onChange={(value) =>
                          updateArea(index, "widthFt", value)
                        }
                      />
                    )}
                    <AreaNumber
                      label={isGable ? "Gable ends" : "Count"}
                      value={area.quantity ?? 1}
                      step={1}
                      onChange={(value) => updateArea(index, "quantity", value)}
                    />
                    <AreaNumber
                      label="Openings sq ft"
                      value={area.openingsSqFt ?? 0}
                      onChange={(value) =>
                        updateArea(index, "openingsSqFt", value)
                      }
                    />
                    <AreaNumber
                      label="Foam inches"
                      value={area.thicknessIn}
                      step={0.5}
                      onChange={(value) =>
                        updateArea(index, "thicknessIn", value)
                      }
                    />
                  </div>

                  <div className="rounded-lg bg-background/40 p-2 text-xs font-mono">
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">
                        {isGable
                          ? "½ × base × rise × ends − openings"
                          : "length × height × count − openings"}
                      </span>
                      <span>{fmtNum(areaSquareFeet(area), 1)} sq ft</span>
                    </div>
                    <div className="flex justify-between gap-3 font-bold">
                      <span>Board feet</span>
                      <span className="text-primary">
                        {fmtNum(areaBoardFeet(area))} bf
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}

            <Card className="p-4 border-primary/40 bg-primary/5">
              <div className="grid grid-cols-2 gap-3">
                <Metric
                  label="Net spray area"
                  value={`${fmtNum(sqft, 1)} sq ft`}
                />
                <Metric
                  label="Installed foam"
                  value={`${fmtNum(installedBf)} bf`}
                  primary
                />
              </div>
            </Card>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div>
              <div className="text-sm font-bold">Real job costs</div>
              <div className="text-[11px] text-muted-foreground">
                Build in chemical loss, labor, prep, travel, overhead, and the
                margin you need.
              </div>
            </div>

            <Card className="p-3 border-border/60">
              <SectionTitle number="1" title="Material and yield" />
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <NumF
                  label="Waste / yield loss %"
                  v={waste}
                  onChange={setWaste}
                />
                <ReadOnlyMetric
                  label="Chemical bf"
                  value={fmtNum(chemicalBf)}
                />
                <ReadOnlyMetric label="Exact sets" value={sets.toFixed(2)} />
                <ReadOnlyMetric
                  label="Sets to have"
                  value={String(wholeSets)}
                />
              </div>
            </Card>

            <Card className="p-3 border-border/60">
              <SectionTitle number="2" title="Crew and prep" />
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                <NumF
                  label="Spray labor $/bf"
                  v={labor}
                  step={0.05}
                  onChange={setLabor}
                />
                <NumF
                  label="Prep hours"
                  v={prepHours}
                  step={0.5}
                  onChange={setPrepHours}
                />
                <NumF
                  label="Prep crew $/hr"
                  v={prepRate}
                  step={5}
                  onChange={setPrepRate}
                />
              </div>
            </Card>

            <Card className="p-3 border-border/60">
              <SectionTitle number="3" title="Travel and job expenses" />
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <NumF
                  label="Round-trip miles"
                  v={travelMiles}
                  onChange={setTravelMiles}
                />
                <NumF
                  label="Vehicle $/mile"
                  v={travelRate}
                  step={0.05}
                  onChange={setTravelRate}
                />
                <NumF
                  label="Mobilization $"
                  v={mobilization}
                  step={25}
                  onChange={setMobilization}
                />
                <NumF
                  label="Other job costs $"
                  v={otherCosts}
                  step={25}
                  onChange={setOtherCosts}
                />
              </div>
            </Card>

            <Card className="p-3 border-primary/40 bg-primary/5">
              <SectionTitle number="4" title="Pricing controls" />
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <NumF label="Overhead %" v={overhead} onChange={setOverhead} />
                <NumF label="Target margin %" v={margin} onChange={setMargin} />
                <NumF label="Discount %" v={discount} onChange={setDiscount} />
                <NumF label="Tax %" v={tax} step={0.01} onChange={setTax} />
              </div>
            </Card>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <ReadOnlyMetric
                label="Loaded cost"
                value={fmtMoney(loadedCost)}
              />
              <ReadOnlyMetric
                label="Bid before tax"
                value={fmtMoney(priceBeforeTax)}
              />
              <ReadOnlyMetric
                label="Gross profit"
                value={fmtMoney(profitAmt)}
              />
              <ReadOnlyMetric
                label="Actual margin"
                value={`${actualMargin.toFixed(1)}%`}
                primary
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <div>
              <div className="text-sm font-bold">Bid review</div>
              <div className="text-[11px] text-muted-foreground">
                Internal calculation audit. The customer printout hides your
                costs and margin.
              </div>
            </div>

            {pricingWarnings.map((warning) => (
              <div
                key={warning}
                className="flex items-start gap-2 rounded-lg border border-caution/30 bg-caution/5 p-2.5 text-xs"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-caution" />
                <span>{warning}</span>
              </div>
            ))}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <ReadOnlyMetric
                label="Net area"
                value={`${fmtNum(sqft, 1)} sq ft`}
              />
              <ReadOnlyMetric
                label="Installed"
                value={`${fmtNum(installedBf)} bf`}
              />
              <ReadOnlyMetric
                label={`Chemical +${waste}%`}
                value={`${fmtNum(chemicalBf)} bf`}
              />
              <ReadOnlyMetric
                label="Material sets"
                value={`${sets.toFixed(2)} (${wholeSets} on hand)`}
              />
            </div>

            <Card className="p-4 border-primary/40 bg-primary/5 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Calculation audit
              </div>
              <AuditGroup title="Measurements">
                {areaRows.map((area, index) => (
                  <Row
                    key={index}
                    k={`${area.name} · ${fmtNum(area.sqft, 1)} sq ft @ ${area.thicknessIn}"`}
                    v={`${fmtNum(area.bf)} bf`}
                  />
                ))}
                <Row
                  k="Installed board feet"
                  v={`${fmtNum(installedBf)} bf`}
                  strong
                />
              </AuditGroup>

              <AuditGroup title="Direct costs">
                <Row
                  k={`Material · ${sets.toFixed(2)} × ${fmtMoney(costPerSet)}`}
                  v={fmtMoney(materialCost)}
                />
                <Row
                  k={`Spray labor · ${fmtNum(installedBf)} bf × $${labor.toFixed(2)}`}
                  v={fmtMoney(laborCost)}
                />
                <Row
                  k={`Prep · ${prepHours} hr × ${fmtMoney(prepRate)}`}
                  v={fmtMoney(prepCost)}
                />
                <Row
                  k={`Travel · ${travelMiles} mi × $${travelRate.toFixed(2)} + mobilization`}
                  v={fmtMoney(travelCost)}
                />
                <Row
                  k="Other job costs"
                  v={fmtMoney(Math.max(0, otherCosts))}
                />
                <Row k="Direct cost" v={fmtMoney(directCost)} strong />
              </AuditGroup>

              <AuditGroup title="Price build-up">
                <Row k={`Overhead · ${overhead}%`} v={fmtMoney(overheadAmt)} />
                <Row k="Loaded cost" v={fmtMoney(loadedCost)} />
                <Row
                  k={`Target price · ${safeMargin}% gross margin`}
                  v={fmtMoney(targetPrice)}
                />
                {discount > 0 && (
                  <Row
                    k={`Discount · ${discount}%`}
                    v={`−${fmtMoney(discountAmt)}`}
                  />
                )}
                <Row k="Price before tax" v={fmtMoney(priceBeforeTax)} strong />
                <Row k={`Tax · ${tax}%`} v={fmtMoney(taxAmt)} />
              </AuditGroup>

              <div className="border-t border-primary/30 pt-3">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Customer total
                    </div>
                    <div className="text-3xl font-black text-primary">
                      {fmtMoney(total)}
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div>${perBf.toFixed(2)}/installed bf</div>
                    <div className="text-muted-foreground">
                      {fmtMoney(profitAmt)} gross profit ·{" "}
                      {actualMargin.toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1 text-[10px] text-muted-foreground">
                  <span>Mat {pctOfTotal(materialCost)}</span>
                  <span>Labor {pctOfTotal(laborCost)}</span>
                  <span>Prep {pctOfTotal(prepCost)}</span>
                  <span>OH {pctOfTotal(overheadAmt)}</span>
                  <span>Tax {pctOfTotal(taxAmt)}</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      <SheetFooter className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 border-t border-border/60 bg-background/95 backdrop-blur">
        <div className="flex w-full items-center gap-2">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep((step - 1) as Step)}
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {step < 4 ? (
            <Button
              className="ml-auto gradient-primary text-primary-foreground font-bold"
              disabled={step === 2 && !measurementValid}
              onClick={() => setStep((step + 1) as Step)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <div className="ml-auto flex gap-2">
              <Button
                variant="outline"
                disabled={!measurementValid || !customerId}
                onClick={() => onCreate(makeEstimate("draft"))}
              >
                Save draft
              </Button>
              <Button
                className="gradient-primary text-primary-foreground font-bold"
                disabled={!measurementValid || !customerId}
                onClick={() => onCreate(makeEstimate("sent"))}
              >
                <Send className="h-4 w-4" /> Send
              </Button>
            </div>
          )}
        </div>
      </SheetFooter>
    </SheetContent>
  );

  function makeEstimate(status: Estimate["status"]): Estimate {
    return {
      id: `es-${Date.now()}`,
      code: `EST-${2213 + Math.floor(Math.random() * 900)}`,
      customerId,
      productId,
      createdAt: new Date().toISOString(),
      status,
      areas,
      wastePct: waste,
      laborRatePerBf: labor,
      travelMiles,
      travelRatePerMile: travelRate,
      mobilizationCost: mobilization,
      prepHours,
      prepRatePerHour: prepRate,
      otherCosts,
      overheadPct: overhead,
      marginPct: margin,
      discountPct: discount,
      taxPct: tax,
      total: Math.round(total),
    };
  }
}

function AreaNumber({
  label,
  value,
  onChange,
  step = 0.1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
}) {
  return (
    <div>
      <Label className="text-[10px] text-muted-foreground">{label}</Label>
      <Input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(event) => onChange(+event.target.value)}
      />
    </div>
  );
}

function NumF({
  label,
  v,
  onChange,
  step = 1,
}: {
  label: string;
  v: number;
  onChange: (value: number) => void;
  step?: number;
}) {
  return (
    <div className="grid gap-1">
      <Label className="text-[10px] uppercase tracking-wider">{label}</Label>
      <Input
        type="number"
        min={0}
        step={step}
        value={v}
        onChange={(event) => onChange(+event.target.value)}
      />
    </div>
  );
}

function SectionTitle({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-primary">
        {number}
      </span>
      {title}
    </div>
  );
}

function Metric({
  label,
  value,
  primary = false,
}: {
  label: string;
  value: string;
  primary?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className={`text-lg font-black ${primary ? "text-primary" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function ReadOnlyMetric({
  label,
  value,
  primary = false,
}: {
  label: string;
  value: string;
  primary?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/30 p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-bold ${primary ? "text-primary" : ""}`}
      >
        {value}
      </div>
    </div>
  );
}

function AuditGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      <div className="space-y-0.5 text-xs font-mono">{children}</div>
    </div>
  );
}

function Row({
  k,
  v,
  strong = false,
}: {
  k: string;
  v: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? "border-t border-primary/20 pt-1 font-bold" : ""}`}
    >
      <span className="min-w-0 truncate text-muted-foreground">{k}</span>
      <span className="shrink-0 font-semibold">{v}</span>
    </div>
  );
}
