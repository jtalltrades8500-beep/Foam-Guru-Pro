// Live-search combobox for spray-foam brand + product. Filters the local
// catalog as the user types, and offers "Use custom" for anything not listed.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Search, Sparkles, Globe, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { FOAM_CATALOG, searchCatalog, type FoamCatalogEntry } from "@/lib/foam-catalog";
import { searchFoamProducts, type MarketProduct } from "@/lib/foam-search.functions";

export type BrandSelection = {
  brand: string;
  product: string;
  type: "closed-cell" | "open-cell";
  fromCatalog: boolean;
};

export function BrandCombobox({
  value,
  onSelect,
}: {
  value?: BrandSelection | null;
  onSelect: (v: BrandSelection) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const results = useMemo(() => searchCatalog(query, 40), [query]);
  const [market, setMarket] = useState<MarketProduct[]>([]);
  const [searching, setSearching] = useState(false);

  // Live market-wide AI search — any brand/product sold today, not just the
  // local catalog. Debounced so typing doesn't spam the model.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) { setMarket([]); setSearching(false); return; }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const found = await searchFoamProducts({ data: { query: q } });
        if (!cancelled) setMarket(found);
      } catch {
        if (!cancelled) setMarket([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 550);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query]);
  const canAddCustom = query.trim().length > 1 &&
    !FOAM_CATALOG.some((e) =>
      `${e.brand} ${e.product}`.toLowerCase() === query.trim().toLowerCase(),
    );

  const pick = (entry: FoamCatalogEntry) => {
    onSelect({ brand: entry.brand, product: entry.product, type: entry.type, fromCatalog: true });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          className="w-full justify-between h-11"
        >
          {value ? (
            <span className="flex items-center gap-2 min-w-0">
              <span className="truncate font-semibold">{value.brand}</span>
              <span className="text-muted-foreground truncate">· {value.product}</span>
            </span>
          ) : (
            <span className="text-muted-foreground flex items-center gap-2">
              <Search className="h-4 w-4" />
              Search foam brand or product…
            </span>
          )}
          <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(92vw,420px)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Type brand or product… (e.g. Heatlok, WALLTITE, oc)"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>
              {canAddCustom ? "No catalog match — use custom below." : "No matches."}
            </CommandEmpty>
            <CommandGroup heading="Catalog">
              {results.map((e) => {
                const active = value?.brand === e.brand && value?.product === e.product;
                return (
                  <CommandItem
                    key={`${e.brand}::${e.product}`}
                    value={`${e.brand} ${e.product}`}
                    onSelect={() => pick(e)}
                    className="flex items-start gap-2"
                  >
                    <Check className={cn("h-4 w-4 mt-0.5", active ? "opacity-100" : "opacity-0")} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{e.product}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{e.brand}</div>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {e.type === "closed-cell" ? "CC" : "OC"}
                    </Badge>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {searching && (
              <div className="flex items-center gap-2 px-3 py-2 text-[11px] text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching the market…
              </div>
            )}
            {market.length > 0 && (
              <CommandGroup heading="Market search (AI)">
                {market
                  .filter((m) => !FOAM_CATALOG.some((c) => c.brand === m.brand && c.product === m.product))
                  .map((m) => (
                    <CommandItem
                      key={`mk-${m.brand}::${m.product}`}
                      value={`mk ${m.brand} ${m.product}`}
                      onSelect={() => {
                        onSelect({ brand: m.brand, product: m.product, type: m.type, fromCatalog: false });
                        setOpen(false);
                      }}
                      className="flex items-start gap-2"
                    >
                      <Globe className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold truncate">{m.product}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{m.brand}</div>
                        {m.summary && <div className="text-[10px] text-muted-foreground truncate">{m.summary}</div>}
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {m.type === "closed-cell" ? "CC" : "OC"}
                      </Badge>
                    </CommandItem>
                  ))}
              </CommandGroup>
            )}
            {canAddCustom && (
              <CommandGroup heading="Custom">
                <CommandItem
                  value={`__custom_cc_${query}`}
                  onSelect={() => {
                    onSelect({ brand: query.trim(), product: query.trim(), type: "closed-cell", fromCatalog: false });
                    setOpen(false);
                  }}
                >
                  <Sparkles className="h-4 w-4 mr-2 text-primary" />
                  Use "{query.trim()}" as closed-cell
                </CommandItem>
                <CommandItem
                  value={`__custom_oc_${query}`}
                  onSelect={() => {
                    onSelect({ brand: query.trim(), product: query.trim(), type: "open-cell", fromCatalog: false });
                    setOpen(false);
                  }}
                >
                  <Sparkles className="h-4 w-4 mr-2 text-primary" />
                  Use "{query.trim()}" as open-cell
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
