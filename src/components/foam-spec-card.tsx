// Displays the AI-fetched TDS spec sheet for a foam product with a refresh
// action. Caches results in the shared company_state via useStore so the whole
// team sees the same specs.
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Sparkles, AlertTriangle } from "lucide-react";
import { lookupFoamSpecs, type FoamSpec } from "@/lib/foam-specs.functions";
import { useStore } from "@/lib/store";
import { catalogKey } from "@/lib/foam-catalog";
import { toast } from "sonner";

export function FoamSpecCard({
  brand,
  product,
}: {
  brand: string;
  product: string;
}) {
  const { state, set } = useStore();
  const key = catalogKey(brand, product);
  const cached: FoamSpec | undefined = (state as any).foamSpecs?.[key];
  const [spec, setSpec] = useState<FoamSpec | null>(cached ?? null);
  const [loading, setLoading] = useState(false);

  const fetchSpec = async () => {
    setLoading(true);
    try {
      const s = await lookupFoamSpecs({ data: { brand, product } });
      setSpec(s);
      set((prev) => {
        const map = { ...((prev as any).foamSpecs ?? {}) } as Record<string, FoamSpec>;
        map[key] = s;
        return { ...prev, foamSpecs: map } as typeof prev;
      });
    } catch (e) {
      toast.error("Couldn't fetch spec sheet", { description: String((e as Error).message ?? e) });
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch on first mount if no cached value
  useEffect(() => {
    if (!cached && brand && product) {
      void fetchSpec();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, product]);

  if (loading && !spec) {
    return (
      <Card className="p-4 border-border/50">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          AI is reading the {brand} {product} TDS…
        </div>
      </Card>
    );
  }

  if (!spec) {
    return (
      <Card className="p-4 border-border/50 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">No spec loaded.</div>
        <Button size="sm" onClick={fetchSpec}><Sparkles className="h-4 w-4 mr-1" /> Fetch spec</Button>
      </Card>
    );
  }

  return (
    <Card className="p-4 border-border/50 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Spec sheet</div>
          <div className="font-bold truncate">{spec.product}</div>
          <div className="text-xs text-muted-foreground truncate">{spec.brand} · {spec.type}</div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="outline" className="text-[10px]">AI</Badge>
          <Button size="icon" variant="ghost" onClick={fetchSpec} disabled={loading} className="h-8 w-8">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        <Field label="Density" value={spec.densityLb != null ? `${spec.densityLb} lb/ft³` : null} />
        <Field label="R-value / in" value={spec.rValuePerInch != null ? spec.rValuePerInch.toString() : null} />
        <Field label="Yield / set" value={spec.bfPerSet != null ? `${spec.bfPerSet.toLocaleString()} bd ft` : null} />
        <Field label="Kit size" value={spec.kitGallonsAB != null ? `${spec.kitGallonsAB} gal (A+B)` : null} />
        <Field label="Mix ratio" value={spec.mixRatio} />
        <Field label="Hose temp" value={spec.hoseTempF} />
        <Field label="Substrate min" value={spec.substrateMinF != null ? `${spec.substrateMinF}°F` : null} />
        <Field label="Ambient" value={spec.ambientMinF != null && spec.ambientMaxF != null ? `${spec.ambientMinF}–${spec.ambientMaxF}°F` : null} />
        <Field label="Fire rating" value={spec.fireRating} />
        <Field label="VOC" value={spec.vocContent} />
        <Field label="Shelf life" value={spec.shelfLifeMonths != null ? `${spec.shelfLifeMonths} mo` : null} />
        <Field label="Tack-free" value={spec.tackFreeMinutes != null ? `${spec.tackFreeMinutes} min` : null} />
      </div>

      {spec.primaryUses.length > 0 && (
        <div>
          <div className="text-[11px] uppercase text-muted-foreground tracking-wide mb-1">Primary uses</div>
          <div className="flex flex-wrap gap-1">
            {spec.primaryUses.map((u) => <Badge key={u} variant="secondary" className="text-[10px]">{u}</Badge>)}
          </div>
        </div>
      )}

      <div className="flex items-start gap-1.5 text-[11px] text-muted-foreground border-t border-border/40 pt-2">
        <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
        <span>{spec.notes}</span>
      </div>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <div className="text-[10px] uppercase text-muted-foreground tracking-wide">{label}</div>
      <div className="font-semibold">{value ?? <span className="text-muted-foreground/50">—</span>}</div>
    </div>
  );
}
