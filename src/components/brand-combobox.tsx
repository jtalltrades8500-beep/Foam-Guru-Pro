// Live-search combobox for spray-foam brand + product. Filters the local
// catalog as the user types, and offers "Use custom" for anything not listed.
import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Search, Sparkles } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { FOAM_CATALOG, searchCatalog, type FoamCatalogEntry } from "@/lib/foam-catalog";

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
