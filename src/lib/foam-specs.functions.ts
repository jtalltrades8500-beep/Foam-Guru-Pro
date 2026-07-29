// Server function: AI lookup of a spray-foam product's technical data sheet
// (TDS) values via Lovable AI Gateway. Returns a structured spec sheet the
// Materials UI displays and the app caches.
import { createServerFn } from "@tanstack/react-start";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { generateText, Output, NoObjectGeneratedError } from "ai";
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
  substrateMinF: number | null;
  ambientMinF: number | null;
  ambientMaxF: number | null;
  fireRating: string | null; // e.g. "Class I / ASTM E84"
  vocContent: string | null;
  shelfLifeMonths: number | null;
  tackFreeMinutes: number | null;
  primaryUses: string[];
  notes: string; // caveats + citations line
  fetchedAt: string;
};

const SpecSchema = z.object({
  type: z.string().nullable(),
  densityLb: z.number().nullable(),
  rValuePerInch: z.number().nullable(),
  bfPerSet: z.number().nullable(),
  kitGallonsAB: z.number().nullable(),
  mixRatio: z.string().nullable(),
  hoseTempF: z.string().nullable(),
  substrateMinF: z.number().nullable(),
  ambientMinF: z.number().nullable(),
  ambientMaxF: z.number().nullable(),
  fireRating: z.string().nullable(),
  vocContent: z.string().nullable(),
  shelfLifeMonths: z.number().nullable(),
  tackFreeMinutes: z.number().nullable(),
  primaryUses: z.array(z.string()),
  notes: z.string(),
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
- fireRating: e.g. "Class I per ASTM E84" or specific FSI/SDI numbers
- vocContent: string (e.g. "<50 g/L")
- primaryUses: 2-5 short items ("attic decks", "crawlspaces", ...)`;

    try {
      const { output } = await generateText({
        model,
        output: Output.object({ schema: SpecSchema }),
        prompt,
      });
      return normalize(data.brand, data.product, output);
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        // Degrade gracefully — surface empty spec with the raw notes.
        return normalize(data.brand, data.product, {
          type: null,
          densityLb: null,
          rValuePerInch: null,
          bfPerSet: null,
          kitGallonsAB: null,
          mixRatio: null,
          hoseTempF: null,
          substrateMinF: null,
          ambientMinF: null,
          ambientMaxF: null,
          fireRating: null,
          vocContent: null,
          shelfLifeMonths: null,
          tackFreeMinutes: null,
          primaryUses: [],
          notes: `AI could not parse a spec sheet. Verify with manufacturer TDS.`,
        });
      }
      throw error;
    }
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
    densityLb: raw.densityLb,
    rValuePerInch: raw.rValuePerInch,
    bfPerSet: raw.bfPerSet,
    kitGallonsAB: raw.kitGallonsAB,
    mixRatio: raw.mixRatio,
    hoseTempF: raw.hoseTempF,
    substrateMinF: raw.substrateMinF,
    ambientMinF: raw.ambientMinF,
    ambientMaxF: raw.ambientMaxF,
    fireRating: raw.fireRating,
    vocContent: raw.vocContent,
    shelfLifeMonths: raw.shelfLifeMonths,
    tackFreeMinutes: raw.tackFreeMinutes,
    primaryUses: raw.primaryUses ?? [],
    notes: raw.notes ?? "AI-sourced from public TDS. Verify with manufacturer before ordering.",
    fetchedAt: new Date().toISOString(),
  };
}
