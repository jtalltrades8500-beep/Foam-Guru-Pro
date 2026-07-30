import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { catalogKey } from "@/lib/foam-catalog";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/status-badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BrandCombobox, type BrandSelection } from "@/components/brand-combobox";
import { FoamSpecCard } from "@/components/foam-spec-card";
import { fmtMoney, fmtNum } from "@/lib/calc";
import { AlertTriangle, Wrench, Plus } from "lucide-react";
import type { FoamProduct, MaterialLot } from "@/lib/seed";
import { toast } from "sonner";

export const Route = createFileRoute("/materials")({
  head: () => ({ meta: [{ title: "Materials & Equipment — Foam Guru" }] }),
  component: MaterialsPage,
});

function MaterialsPage() {
  const { state, set } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  return (
    <div className="space-y-5">
      <PageHeader
        title="Materials & Equipment"
        subtitle="Track A/B sets, lot numbers, and machine service intervals."
        actions={<AddMaterialSheet />}
      />
      <Tabs defaultValue="inventory">
        <TabsList>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="finder">Product finder</TabsTrigger>
          <TabsTrigger value="equipment">Equipment</TabsTrigger>
        </TabsList>
        <TabsContent value="finder" className="mt-4">
          <ProductFinder />
        </TabsContent>
        <TabsContent value="inventory" className="mt-4">
          {state.materials.length === 0 && (
            <Card className="p-6 border-dashed text-center text-sm text-muted-foreground">
              No material lots yet. Tap <b>Add material</b> to search a brand and let AI pull the spec sheet.
            </Card>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {state.materials.map((m) => {
              const p = state.products.find((p) => p.id === m.productId);
              const pct = (m.gallonsRemaining / m.gallonsTotal) * 100;
              const low = m.gallonsRemaining < m.reorderLevel;
              return (
                <Card key={m.id} className={"p-4 border-border/50 " + (low ? "border-caution/40 bg-caution/5" : "")}>
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <div className="text-xs text-muted-foreground">Lot {m.lotNumber}</div>
                      <div className="font-bold truncate">{p?.name}</div>
                      <div className="text-xs text-muted-foreground">{p?.manufacturer} · {p?.type}</div>
                    </div>
                    {low && <span className="text-caution flex items-center gap-1 text-xs font-semibold"><AlertTriangle className="h-3.5 w-3.5" /> Low</span>}
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1"><span>{m.gallonsRemaining} / {m.gallonsTotal} gal</span><span>{Math.round(pct)}%</span></div>
                    <Progress value={pct} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div><div className="text-muted-foreground text-[10px] uppercase">Received</div><div>{new Date(m.received).toLocaleDateString()}</div></div>
                    {isOwner && <div><div className="text-muted-foreground text-[10px] uppercase">Cost / gal</div><div className="font-bold">{fmtMoney(m.costPerGallon)}</div></div>}
                  </div>
                  {p && <SpecInline brand={p.manufacturer} product={p.name} />}
                </Card>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="equipment" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {state.equipment.map((e) => {
              const pct = (e.runtimeHours / e.nextServiceHours) * 100;
              return (
                <Card key={e.id} className="p-4 border-border/50">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <div className="text-xs text-muted-foreground">{e.model}</div>
                      <div className="font-bold truncate">{e.name}</div>
                      <div className="text-xs text-muted-foreground">SN {e.serial}</div>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1"><span>{fmtNum(e.runtimeHours)} / {fmtNum(e.nextServiceHours)} h</span><span>{Math.round(pct)}%</span></div>
                    <Progress value={pct} />
                  </div>
                  <div className="mt-3 text-xs">
                    <div className="text-muted-foreground text-[10px] uppercase">Last serviced</div>
                    <div>{new Date(e.lastServiced).toLocaleDateString()}</div>
                  </div>
                  {e.issues.length > 0 && (
                    <ul className="mt-3 text-xs space-y-1">
                      {e.issues.map((iss) => <li key={iss} className="flex items-start gap-1.5 text-caution"><Wrench className="h-3 w-3 mt-0.5" />{iss}</li>)}
                    </ul>
                  )}
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );

}

function autoLot(brand: BrandSelection | null) {
  const initials = (brand?.product ?? "LOT")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
  const d = new Date();
  return `${initials || "LOT"}-${d.getFullYear().toString().slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.floor(Math.random() * 900 + 100)}`;
}

function AddMaterialSheet({
  presetBrand,
  trigger,
  openSignal,
}: {
  presetBrand?: BrandSelection | null;
  trigger?: React.ReactNode;
  openSignal?: number;
}) {
  const { state, set } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const [open, setOpen] = useState(false);
  const [brand, setBrand] = useState<BrandSelection | null>(presetBrand ?? null);
  const [lotNumber, setLotNumber] = useState("");
  const [gallons, setGallons] = useState("110");
  const [costPerGallon, setCostPerGallon] = useState("");

  // Follow the preset brand from the product finder
  useEffect(() => {
    if (presetBrand) setBrand(presetBrand);
  }, [presetBrand?.brand, presetBrand?.product]);

  useEffect(() => {
    if (openSignal) setOpen(true);
  }, [openSignal]);

  const spec = brand
    ? ((state as any).foamSpecs?.[catalogKey(brand.brand, brand.product)] as
        | { bfPerSet?: number | null; kitGallonsAB?: number | null; ambientMinF?: number | null; ambientMaxF?: number | null; substrateMinF?: number | null }
        | undefined)
    : undefined;

  // Prefill kit size from the AI spec sheet once it loads
  useEffect(() => {
    if (spec?.kitGallonsAB) setGallons(String(spec.kitGallonsAB));
  }, [spec?.kitGallonsAB]);

  const save = () => {
    if (!brand) return toast.error("Pick a foam brand first");
    const gal = Math.max(1, Number(gallons) || spec?.kitGallonsAB || 110);
    const cost = Number(costPerGallon) || 0;
    const lotNo = lotNumber.trim() || autoLot(brand);

    // Ensure product exists in the shared product list
    let product = state.products.find(
      (p) => p.name.toLowerCase() === brand.product.toLowerCase() &&
             p.manufacturer.toLowerCase() === brand.brand.toLowerCase(),
    );
    const newProduct: FoamProduct | null = product
      ? null
      : {
          id: `p-${Date.now()}`,
          name: brand.product,
          manufacturer: brand.brand,
          type: brand.type,
          theoreticalBfPerSet: spec?.bfPerSet ?? (brand.type === "closed-cell" ? 4000 : 16000),
          costPerSet: cost * gal || (brand.type === "closed-cell" ? 1500 : 1200),
          ambientMinF: spec?.ambientMinF ?? 40,
          ambientMaxF: spec?.ambientMaxF ?? 110,
          substrateMinF: spec?.substrateMinF ?? 40,
          hoseTempF: brand.type === "closed-cell" ? [125, 135] : [110, 125],
        };
    if (newProduct) product = newProduct;

    const lot: MaterialLot = {
      id: `m-${Date.now()}`,
      productId: product!.id,
      lotNumber: lotNo,
      received: new Date().toISOString(),
      gallonsRemaining: gal,
      gallonsTotal: gal,
      reorderLevel: Math.round(gal * 0.2),
      costPerGallon: cost || (product!.costPerSet / gal),
    };

    set((s) => ({
      ...s,
      products: newProduct ? [newProduct, ...s.products] : s.products,
      materials: [lot, ...s.materials],
    }));
    toast.success(`Added lot ${lot.lotNumber} — ${brand.product}`);
    setOpen(false);
    setBrand(presetBrand ?? null);
    setLotNumber("");
    setGallons("110");
    setCostPerGallon("");
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {trigger !== undefined ? (
        trigger ? <SheetTrigger asChild>{trigger}</SheetTrigger> : null
      ) : (
        <SheetTrigger asChild>
          <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> Add material</Button>
        </SheetTrigger>
      )}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>New material lot</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 mt-4">
          <div className="space-y-1.5">
            <Label>Brand & product</Label>
            <BrandCombobox value={brand} onSelect={setBrand} />
            {brand && !brand.fromCatalog && (
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Badge variant="outline" className="text-[10px]">Custom</Badge>
                Not in catalog — AI will still attempt a spec lookup.
              </div>
            )}
          </div>

          {brand && (
            <FoamSpecCard brand={brand.brand} product={brand.product} />
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Lot number <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} placeholder={autoLotPlaceholder} />
            </div>
            <div className="space-y-1.5">
              <Label>Gallons (A+B)</Label>
              <Input inputMode="numeric" value={gallons} onChange={(e) => setGallons(e.target.value)} />
            </div>
          </div>
          {isOwner && (
            <div className="space-y-1.5">
              <Label>Cost per gallon</Label>
              <Input inputMode="decimal" value={costPerGallon} onChange={(e) => setCostPerGallon(e.target.value)} placeholder="13.20" />
            </div>
          )}
          <Button className="w-full" onClick={save} disabled={!brand}>
            {brand ? `Save lot — ${brand.product}` : "Pick a brand to save"}
          </Button>
          {!brand && (
            <p className="text-[11px] text-muted-foreground text-center">
              Search a brand above, then Save. Lot number auto-generates if you leave it blank.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

const autoLotPlaceholder = "auto-generated";

function ProductFinder() {
  const [pick, setPick] = useState<BrandSelection | null>(null);
  const [saveSignal, setSaveSignal] = useState(0);
  return (
    <div className="space-y-3">
      <Card className="p-4 border-primary/40 bg-primary/5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-primary">
          Find any foam on the market
        </div>
        <p className="text-[11px] text-muted-foreground">
          Type any brand, product, or description. Results come from the catalog plus a live
          market search, then AI pulls the spec sheet and links the published TDS / SDS.
        </p>
        <BrandCombobox value={pick} onSelect={setPick} />
      </Card>
      {pick ? (
        <>
          <FoamSpecCard brand={pick.brand} product={pick.product} />
          <Button className="w-full gap-1" onClick={() => setSaveSignal((n) => n + 1)}>
            <Plus className="h-4 w-4" /> Save {pick.product} to inventory
          </Button>
          <AddMaterialSheet presetBrand={pick} trigger={null} openSignal={saveSignal} />
        </>
      ) : (
        <Card className="p-6 border-dashed text-center text-sm text-muted-foreground">
          Search a product above to pull its data sheet.
        </Card>
      )}
    </div>
  );
}

function SpecInline({ brand, product }: { brand: string; product: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 border-t border-border/40 pt-2">
      {!open ? (
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="h-7 text-[11px] px-2">
          View AI spec sheet
        </Button>
      ) : (
        <FoamSpecCard brand={brand} product={product} />
      )}
    </div>
  );
}
