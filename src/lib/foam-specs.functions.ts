// Server function: AI lookup of a spray-foam product's technical data sheet
// (TDS) values via Lovable AI Gateway. Returns a structured spec sheet the
// Materials UI displays and the app caches.
import { createServerFn } from "@tanstack/react-start";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { generateText } from "ai";
import { parseJsonLoose } from "./json-parse";
import { z } from "zod";

const InputSchema = z.object({
  brand: z.string().min(1),
  product: z.string().min(1),
});

export type FoamSpec = {
  brand: string;
  product: string;
  type: string; // "closed-cell" | "open-cell" | "hybrid" | "unknown"
  densityLb: number | null; // lb/ft³
  rValuePerInch: number | null;
  bfPerSet: number | null; // theoretical board feet per 55+55 gal set
  kitGallonsAB: number | null; // total gallons in one A+B set
  mixRatio: string | null; // e.g. "1:1 by volume"
  hoseTempF: string | null; // e.g. "125-135°F"
  barrelTempF: string | null; // drum/barrel temp range while spraying, e.g. "70-80°F"
  aHeaterF: string | null; // A-side (ISO) primary heater setting
  bHeaterF: string | null; // B-side (resin) primary heater setting
  pressurePsi: string | null; // dynamic spray pressure range, e.g. "1000-1200 psi"
  pressureImbalanceMaxPsi: number | null; // max acceptable A/B pressure delta
  minPassInches: number | null; // min lift thickness per pass
  maxPassInches: number | null; // max lift thickness per pass
  passCoolMinutes: number | null; // cool-down/wait between passes
  substrateMinF: number | null;
  ambientMinF: number | null;
  ambientMaxF: number | null;
  fireRating: string | null; // e.g. "Class I / ASTM E84"
  vocContent: string | null;
  shelfLifeMonths: number | null;
  tackFreeMinutes: number | null;
  primaryUses: string[];
  notes: string; // caveats + citations line
  manufacturerSite: string | null;
  documents: FoamDocument[]; // TDS / SDS / code report links
  fetchedAt: string;
};

export type FoamDocument = {
  label: string;
  kind: string; // TDS | SDS | Code report | Install guide | Other
  url: string;
  verified: boolean; // false = AI-suggested link, may need a search fallback
};

const SpecSchema = z.object({
  type: z.string().nullish(),
  densityLb: z.coerce.number().nullish(),
  rValuePerInch: z.coerce.number().nullish(),
  bfPerSet: z.coerce.number().nullish(),
  kitGallonsAB: z.coerce.number().nullish(),
  mixRatio: z.string().nullish(),
  hoseTempF: z.string().nullish(),
  barrelTempF: z.string().nullish(),
  aHeaterF: z.string().nullish(),
  bHeaterF: z.string().nullish(),
  pressurePsi: z.string().nullish(),
  pressureImbalanceMaxPsi: z.coerce.number().nullish(),
  minPassInches: z.coerce.number().nullish(),
  maxPassInches: z.coerce.number().nullish(),
  passCoolMinutes: z.coerce.number().nullish(),
  substrateMinF: z.coerce.number().nullish(),
  ambientMinF: z.coerce.number().nullish(),
  ambientMaxF: z.coerce.number().nullish(),
  fireRating: z.string().nullish(),
  vocContent: z.string().nullish(),
  shelfLifeMonths: z.coerce.number().nullish(),
  tackFreeMinutes: z.coerce.number().nullish(),
  primaryUses: z.array(z.string()).nullish(),
  notes: z.string().nullish(),
  manufacturerSite: z.string().nullish(),
  documents: z.array(z.object({
    label: z.string().nullish(),
    kind: z.string().nullish(),
    url: z.string(),
  })).nullish(),
});

export const lookupFoamSpecs = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => InputSchema.parse(raw))
  .handler(async ({ data }): Promise<FoamSpec> => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3.6-flash");

    const prompt = `Look up the manufacturer technical data sheet (TDS) for this spray polyurethane foam product and return the key values.

Brand: ${data.brand}
Product: ${data.product}

Return numeric values in the stated units. Use null when you don't have a confident value — do not guess. In "notes", state one short line indicating the values are drawn from public TDS/manufacturer literature (with the manufacturer's name), and any important caveat (e.g. "verify with printed TDS before ordering").

Units:
- densityLb: lb/ft³ (typical closed-cell ~2.0, open-cell ~0.5)
- rValuePerInch: R-value per inch (aged, per TDS)
- bfPerSet: theoretical board feet per full A+B set at the product's rated density
- kitGallonsAB: total gallons in one A+B set (usually 110 = 55 + 55)
- mixRatio: e.g. "1:1 by volume"
- hoseTempF: e.g. "125-135°F"
- barrelTempF: recommended drum/barrel (material) temperature range while spraying, e.g. "70-80°F"
- aHeaterF: recommended A-side (ISO) primary heater setting/range, e.g. "125-130°F"
- bHeaterF: recommended B-side (resin) primary heater setting/range, e.g. "120-130°F"
- pressurePsi: recommended dynamic spray pressure range at the gun, e.g. "1000-1200 psi"
- pressureImbalanceMaxPsi: max acceptable A vs B pressure difference in psi (typically 100-200)
- minPassInches: minimum lift/pass thickness in inches per the TDS (e.g. 0.5)
- maxPassInches: maximum lift/pass thickness in inches per the TDS (closed-cell typically 1-2, open-cell often much thicker)
- passCoolMinutes: recommended cool-down/wait time in minutes between passes
- fireRating: e.g. "Class I per ASTM E84" or specific FSI/SDI numbers
- vocContent: string (e.g. "<50 g/L")
- primaryUses: 2-5 short items ("attic decks", "crawlspaces", ...)
- manufacturerSite: the manufacturer's product page URL if you are confident, else null
- documents: up to 5 published document links for THIS product — technical data sheet (TDS), safety data sheets (SDS A-side and B-side), ICC-ES / code evaluation report, installation guide. kind must be one of "TDS", "SDS", "Code report", "Install guide", "Other". Use full https URLs on the manufacturer's own domain. Omit any link you are not confident exists — an empty list is better than a wrong URL.`;

    const { text } = await generateText({
      model,
      prompt: `${prompt}

Respond with JSON only (no prose, no markdown fence) matching these keys: type, densityLb, rValuePerInch, bfPerSet, kitGallonsAB, mixRatio, hoseTempF, barrelTempF, aHeaterF, bHeaterF, pressurePsi, pressureImbalanceMaxPsi, minPassInches, maxPassInches, passCoolMinutes, substrateMinF, ambientMinF, ambientMaxF, fireRating, vocContent, shelfLifeMonths, tackFreeMinutes, primaryUses (array of strings), notes, manufacturerSite, documents (array of {label, kind, url}). Use null for unknown values.`,
    });

    const parsed = SpecSchema.safeParse(parseJsonLoose(text));
    if (parsed.success) return normalize(data.brand, data.product, parsed.data);

    return normalize(data.brand, data.product, {
      type: null, densityLb: null, rValuePerInch: null, bfPerSet: null, kitGallonsAB: null,
      mixRatio: null, hoseTempF: null, barrelTempF: null, aHeaterF: null, bHeaterF: null,
      pressurePsi: null, pressureImbalanceMaxPsi: null, minPassInches: null, maxPassInches: null, passCoolMinutes: null,
      substrateMinF: null, ambientMinF: null, ambientMaxF: null,
      fireRating: null, vocContent: null, shelfLifeMonths: null, tackFreeMinutes: null,
      primaryUses: [], notes: "AI could not parse a spec sheet. Use the data sheet links below to pull the manufacturer TDS.",
      manufacturerSite: null, documents: [],
    });
  });

function normalize(
  brand: string,
  product: string,
  raw: z.infer<typeof SpecSchema>,
): FoamSpec {
  return {
    brand,
    product,
    type: raw.type ?? "unknown",
    densityLb: raw.densityLb ?? null,
    rValuePerInch: raw.rValuePerInch ?? null,
    bfPerSet: raw.bfPerSet ?? null,
    kitGallonsAB: raw.kitGallonsAB ?? null,
    mixRatio: raw.mixRatio ?? null,
    hoseTempF: raw.hoseTempF ?? null,
    barrelTempF: raw.barrelTempF ?? null,
    aHeaterF: raw.aHeaterF ?? null,
    bHeaterF: raw.bHeaterF ?? null,
    pressurePsi: raw.pressurePsi ?? null,
    pressureImbalanceMaxPsi: raw.pressureImbalanceMaxPsi ?? null,
    minPassInches: raw.minPassInches ?? null,
    maxPassInches: raw.maxPassInches ?? null,
    passCoolMinutes: raw.passCoolMinutes ?? null,
    substrateMinF: raw.substrateMinF ?? null,
    ambientMinF: raw.ambientMinF ?? null,
    ambientMaxF: raw.ambientMaxF ?? null,
    fireRating: raw.fireRating ?? null,
    vocContent: raw.vocContent ?? null,
    shelfLifeMonths: raw.shelfLifeMonths ?? null,
    tackFreeMinutes: raw.tackFreeMinutes ?? null,
    primaryUses: raw.primaryUses ?? [],
    notes: raw.notes ?? "AI-sourced from public TDS. Verify with manufacturer before ordering.",
    manufacturerSite: raw.manufacturerSite || null,
    documents: (raw.documents ?? [])
      .filter((d) => /^https?:\/\//i.test(d.url ?? ""))
      .slice(0, 6)
      .map((d) => ({ label: d.label || d.kind || "Document", kind: d.kind || "Other", url: d.url, verified: false })),
    fetchedAt: new Date().toISOString(),
  };
}
