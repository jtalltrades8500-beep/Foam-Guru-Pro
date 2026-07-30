// Displays the AI-fetched TDS spec sheet for a foam product with a refresh
// action. Caches results in the shared company_state via useStore so the whole
// team sees the same specs.
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Sparkles, AlertTriangle, FileText, ExternalLink, Search } from "lucide-react";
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
  const cachedRaw: FoamSpec | undefined = (state as any).foamSpecs?.[key];
  // Specs cached before spray/pass settings existed lack these keys — treat as stale.
  const isStale = !!cachedRaw && (!("pressurePsi" in (cachedRaw as any)) || !("maxPassInches" in (cachedRaw as any)));
  const cached = isStale ? undefined : cachedRaw;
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

  // Auto-fetch on first mount if no cached value (or the cache predates spray settings)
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

  const cc = !/open/i.test(spec.type ?? "");
  const fb = {
    barrel: "70-80°F (keep drums conditioned, never below 65°F)",
    hose: cc ? "125-135°F" : "115-125°F",
    heater: cc ? "125-135°F" : "115-125°F",
    pressure: cc ? "1,000-1,200 psi dynamic" : "800-1,000 psi dynamic",
    minPass: cc ? '0.5"' : '1"',
    maxPass: cc ? '2"' : '6"',
    cool: cc ? "10-15 min between passes" : "burn-off before next pass",
  };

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
        <Field label="Substrate min" value={spec.substrateMinF != null ? `${spec.substrateMinF}°F` : null} />
        <Field label="Ambient" value={spec.ambientMinF != null && spec.ambientMaxF != null ? `${spec.ambientMinF}–${spec.ambientMaxF}°F` : null} />
        <Field label="Fire rating" value={spec.fireRating} />
        <Field label="VOC" value={spec.vocContent} />
        <Field label="Shelf life" value={spec.shelfLifeMonths != null ? `${spec.shelfLifeMonths} mo` : null} />
        <Field label="Tack-free" value={spec.tackFreeMinutes != null ? `${spec.tackFreeMinutes} min` : null} />
      </div>

      <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
        <div className="text-[11px] uppercase text-primary tracking-wide font-bold mb-2">
          Spray settings — barrel temps &amp; pressure
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <Field label="Barrel / drum temp" value={spec.barrelTempF} fallback={fb.barrel} />
          <Field label="Hose temp" value={spec.hoseTempF} fallback={fb.hose} />
          <Field label="A-side heater (ISO)" value={spec.aHeaterF} fallback={fb.heater} />
          <Field label="B-side heater (resin)" value={spec.bHeaterF} fallback={fb.heater} />
          <Field label="Spray pressure" value={spec.pressurePsi} fallback={fb.pressure} />
          <Field
            label="Max A/B imbalance"
            value={spec.pressureImbalanceMaxPsi != null ? `${spec.pressureImbalanceMaxPsi} psi` : null}
            fallback="100-200 psi"
          />
          <Field
            label="Min pass thickness"
            value={spec.minPassInches != null ? `${spec.minPassInches}"` : null}
            fallback={fb.minPass}
          />
          <Field
            label="Max pass thickness"
            value={spec.maxPassInches != null ? `${spec.maxPassInches}"` : null}
            fallback={fb.maxPass}
          />
          <Field
            label="Between passes"
            value={spec.passCoolMinutes != null ? `${spec.passCoolMinutes} min cool` : null}
            fallback={fb.cool}
          />
        </div>
        <div className="text-[10px] text-muted-foreground mt-2">
          Values marked <span className="italic">typical</span> aren't on the published TDS — they're standard
          industry starting points. Dial in to ambient conditions, hose length, and the printed data sheet.
        </div>
      </div>

      <div>
        <div className="text-[11px] uppercase text-muted-foreground tracking-wide mb-1">Data sheets</div>
        <div className="flex flex-col gap-1">
          {(spec.documents ?? []).map((d) => (
            <a
              key={d.url}
              href={d.url}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-2 text-xs rounded-md border border-border/50 px-2 py-1.5 hover:border-primary/60 hover:bg-primary/5"
            >
              <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate flex-1">{d.label}</span>
              <Badge variant="outline" className="text-[9px] shrink-0">{d.kind}</Badge>
              <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
            </a>
          ))}
          {spec.manufacturerSite && (
            <a
              href={spec.manufacturerSite}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-2 text-xs rounded-md border border-border/50 px-2 py-1.5 hover:border-primary/60 hover:bg-primary/5"
            >
              <ExternalLink className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate flex-1">Manufacturer product page</span>
            </a>
          )}
          {[
            { t: "Search the official TDS (pdf)", q: `${spec.brand} ${spec.product} technical data sheet pdf` },
            { t: "Search the SDS (A-side & B-side)", q: `${spec.brand} ${spec.product} safety data sheet pdf` },
            { t: "Search the code / ESR report", q: `${spec.brand} ${spec.product} ICC-ES evaluation report` },
          ].map((l) => (
            <a
              key={l.t}
              href={`https://www.google.com/search?q=${encodeURIComponent(l.q)}`}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-2 text-xs rounded-md border border-dashed border-border/60 px-2 py-1.5 hover:border-primary/60"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate flex-1">{l.t}</span>
            </a>
          ))}
        </div>
        <div className="text-[10px] text-muted-foreground mt-1">
          AI-suggested links — confirm the document opens on the manufacturer's site before relying on it.
        </div>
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

function Field({ label, value, fallback }: { label: string; value: string | null; fallback?: string }) {
  const showFallback = !value && !!fallback;
  return (
    <div>
      <div className="text-[10px] uppercase text-muted-foreground tracking-wide">{label}</div>
      <div className={showFallback ? "font-semibold text-muted-foreground" : "font-semibold"}>
        {value ?? (fallback ? <>{fallback} <span className="italic text-[10px]">typical</span></> : <span className="text-muted-foreground/50">—</span>)}
      </div>
    </div>
  );
}
