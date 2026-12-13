import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/status-badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BrandCombobox, type BrandSelection } from "@/components/brand-combobox";
import { FoamSpecCard } from "@/components/foam-spec-card";
import { searchCatalog, type FoamCatalogEntry } from "@/lib/foam-catalog";
import { fmtMoney, fmtNum } from "@/lib/calc";
import { AlertTriangle, Wrench, Plus, Search, X } from "lucide-react";
import type { FoamProduct, MaterialLot } from "@/lib/seed";
import { toast } from "sonner";

export const Route = createFileRoute("/materials")({
  head: () => ({ meta: [{ title: "Materials & Equipment — Foam Guru" }] }),
  component: MaterialsPage,
});

function MaterialsPage() {
  const { state, set } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const [materialQuery, setMaterialQuery] = useState("");
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [initialBrand, setInitialBrand] = useState<BrandSelection | null>(null);
  const filteredMaterials = useMemo(() => {
    const query = materialQuery.trim().toLocaleLowerCase();
    if (!query) return state.materials;
    return state.materials.filter((material) => {
      const product = state.products.find((item) => item.id === material.productId);
      return [
        material.lotNumber,
        product?.name,
        product?.manufacturer,
        product?.type,
      ].some((value) => value?.toLocaleLowerCase().includes(query));
    });
  }, [materialQuery, state.materials, state.products]);

  const catalogMatches = useMemo(
    () => materialQuery.trim() ? searchCatalog(materialQuery, 8) : [],
    [materialQuery],
  );
  const canAddCustomBrand = materialQuery.trim().length > 1 && !catalogMatches.some(
    (entry) => `${entry.brand} ${entry.product}`.toLocaleLowerCase() === materialQuery.trim().toLocaleLowerCase(),
  );

  function addCatalogProduct(entry: FoamCatalogEntry) {
    setInitialBrand({ brand: entry.brand, product: entry.product, type: entry.type, fromCatalog: true });
    setAddMaterialOpen(true);
  }

  function addCustomBrand(type: BrandSelection["type"]) {
    const query = materialQuery.trim();
    setInitialBrand({ brand: query, product: query, type, fromCatalog: false });
    setAddMaterialOpen(true);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Materials & Equipment"
        subtitle="Track A/B sets, lot numbers, and machine service intervals."
        actions={<Button size="sm" className="gap-1" onClick={() => { setInitialBrand(null); setAddMaterialOpen(true); }}><Plus className="h-4 w-4" /> Add material</Button>}
      />
      <Tabs defaultValue="inventory">
        <TabsList><TabsTrigger value="inventory">Inventory</TabsTrigger><TabsTrigger value="equipment">Equipment</TabsTrigger></TabsList>
        <TabsContent value="inventory" className="mt-4">
          <div className="mb-4 space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Search material inventory"
                  placeholder="Search by product, brand, or lot number…"
                  value={materialQuery}
                  onChange={(event) => setMaterialQuery(event.target.value)}
                  className="pl-9 pr-10"
                />
                {materialQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Clear material search"
                    className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
                    onClick={() => setMaterialQuery("")}
                  ><X className="h-4 w-4" /></Button>
                )}
              </div>
              <div className="text-xs text-muted-foreground" aria-live="polite">
                Showing {filteredMaterials.length} of {state.materials.length} material lots
              </div>
              {materialQuery.trim() && (catalogMatches.length > 0 || canAddCustomBrand) && (
                <Card className="p-3 space-y-2">
                  <div className="text-sm font-semibold">Find products to add</div>
                  {catalogMatches.map((entry) => (
                    <div key={`${entry.brand}:${entry.product}`} className="flex items-center justify-between gap-3 border-t border-border/50 pt-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{entry.product}</div>
                        <div className="text-xs text-muted-foreground truncate">{entry.brand} · {entry.type}</div>
                      </div>
                      <Button type="button" size="sm" variant="outline" onClick={() => addCatalogProduct(entry)}>Add lot</Button>
                    </div>
                  ))}
                  {canAddCustomBrand && (
                    <div className="border-t border-border/50 pt-2">
                      <div className="text-xs text-muted-foreground mb-2">
                        Not in the catalog? Add “{materialQuery.trim()}” as a custom product. Foam Guru will try to find its specs.
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => addCustomBrand("closed-cell")}>Add as closed-cell</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => addCustomBrand("open-cell")}>Add as open-cell</Button>
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </div>
          {state.materials.length === 0 && (
            <Card className="p-6 border-dashed text-center text-sm text-muted-foreground">
              No material lots yet. Tap <b>Add material</b> to search a brand and let AI pull the spec sheet.
            </Card>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredMaterials.map((m) => {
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
          {state.materials.length > 0 && filteredMaterials.length === 0 && (
            <Card className="mt-3 p-6 border-dashed text-center text-sm text-muted-foreground">
              No material lots match “{materialQuery}”. Try a different product, brand, or lot number.
            </Card>
          )}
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
                  {isOwner && <div className="mt-4 border-t border-border/50 pt-3 space-y-2">
                    <div className="grid gap-1"><Label className="text-[10px] uppercase">Next service at (hours)</Label>
                      <Input type="number" min={e.runtimeHours} value={e.nextServiceHours} onChange={(event) => {
                        const nextServiceHours = Math.max(e.runtimeHours, Number(event.target.value) || e.runtimeHours);
                        set((s) => ({ ...s, equipment: s.equipment.map((item) => item.id === e.id ? { ...item, nextServiceHours, status: item.status === "needs_repair" ? item.status : item.runtimeHours >= nextServiceHours ? "service_due" : "ok" } : item) }));
                      }} />
                    </div>
                    <Button size="sm" variant="outline" className="w-full" onClick={() => {
                      set((s) => ({ ...s, equipment: s.equipment.map((item) => item.id === e.id ? {
                        ...item,
                        lastServiced: new Date().toISOString(),
                        status: item.status === "needs_repair" ? item.status : item.runtimeHours >= item.nextServiceHours ? "service_due" : "ok",
                      } : item) }));
                      toast.success(`Service record saved for ${e.name}`);
                    }}>Log service</Button>
                  </div>}
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
      <AddMaterialSheet
        open={addMaterialOpen}
        onOpenChange={setAddMaterialOpen}
        initialBrand={initialBrand}
      />
    </div>
  );

}

function AddMaterialSheet({
  open,
  onOpenChange,
  initialBrand,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialBrand: BrandSelection | null;
}) {
    const { state, set } = useStore();
    const isOwner = state.role === "owner" || state.role === "super_admin";
    const [brand, setBrand] = useState<BrandSelection | null>(initialBrand);
    const [lotNumber, setLotNumber] = useState("");
    const [gallons, setGallons] = useState("110");
    const [costPerGallon, setCostPerGallon] = useState("");

    useEffect(() => {
      if (open) {
        setBrand(initialBrand);
        setLotNumber("");
        setGallons("110");
        setCostPerGallon("");
      }
    }, [open, initialBrand]);

    const save = () => {
      if (!brand) return toast.error("Pick a foam brand");
      if (!lotNumber.trim()) return toast.error("Lot number required");
      const gal = Math.max(1, Number(gallons) || 110);
      const cost = Number(costPerGallon) || 0;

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
            theoreticalBfPerSet: brand.type === "closed-cell" ? 4000 : 16000,
            costPerSet: cost * gal || (brand.type === "closed-cell" ? 1500 : 1200),
            ambientMinF: 40,
            ambientMaxF: 110,
            substrateMinF: 40,
            hoseTempF: brand.type === "closed-cell" ? [125, 135] : [110, 125],
          };
      if (newProduct) product = newProduct;

      const lot: MaterialLot = {
        id: `m-${Date.now()}`,
        productId: product!.id,
        lotNumber: lotNumber.trim(),
        received: new Date().toISOString(),
        gallonsRemaining: gal,
        gallonsTotal: gal,
        reorderLevel: Math.round(gal * 0.2),
        costPerGallon: cost || (product!.costPerSet / 110),
      };

      set((s) => ({
        ...s,
        products: newProduct ? [newProduct, ...s.products] : s.products,
        materials: [lot, ...s.materials],
      }));
      toast.success(`Added lot ${lot.lotNumber} — ${brand.product}`);
      onOpenChange(false);
      setBrand(null);
      setLotNumber("");
      setGallons("110");
      setCostPerGallon("");
    };

    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>New material lot</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-1.5">
              <Label>Brand & product</Label>
              <BrandCombobox value={brand} onSelect={setBrand} />
              {brand && !brand.fromCatalog && (
                <div className="space-y-2 rounded-md border border-border/50 p-3">
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px]">Custom</Badge>
                    Not in catalog — Foam Guru will attempt a spec lookup.
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1"><Label className="text-xs">Brand / manufacturer</Label><Input value={brand.brand} onChange={(event) => setBrand({ ...brand, brand: event.target.value })} /></div>
                    <div className="space-y-1"><Label className="text-xs">Product</Label><Input value={brand.product} onChange={(event) => setBrand({ ...brand, product: event.target.value })} /></div>
                  </div>
                </div>
              )}
            </div>

            {brand && (
              <FoamSpecCard brand={brand.brand} product={brand.product} />
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Lot number</Label>
                <Input value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} placeholder="GP-CC20-8842" />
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
            <Button className="w-full" onClick={save}>Save lot</Button>
          </div>
        </SheetContent>
      </Sheet>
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
