// Server function: market-wide spray foam product search. Returns real
// manufacturer products matching a free-text query (any brand on the market),
// not just the local seed catalog.
import { createServerFn } from "@tanstack/react-start";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { generateText } from "ai";
import { parseJsonLoose } from "./json-parse";
import { z } from "zod";

const InputSchema = z.object({ query: z.string().min(2) });

const ResultSchema = z.object({
  products: z.array(
    z.object({
      brand: z.string(),
      product: z.string(),
      type: z.string().nullish(),
      summary: z.string().nullish(),
      manufacturerSite: z.string().nullish(),
    }),
  ),
});

export type MarketProduct = {
  brand: string;
  product: string;
  type: "closed-cell" | "open-cell";
  summary: string;
  manufacturerSite: string | null;
};

export const searchFoamProducts = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => InputSchema.parse(raw))
  .handler(async ({ data }): Promise<MarketProduct[]> => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3.6-flash");

    const prompt = `You are a spray polyurethane foam (SPF) product database for a US insulation contractor.

Search query: "${data.query}"

Return up to 8 REAL spray foam products currently sold on the North American market that match the query. The query may be a manufacturer name, a product name, a partial name, or a description (e.g. "HFO closed cell 2 lb", "roofing foam", "Lapolla").

Rules:
- Only real, commercially available products from real manufacturers (Huntsman Building Solutions, Demilec, Icynene-Lapolla, BASF, NCFI, Gaco, SES Foam, Carlisle SFI, Johns Manville, Accella, Bayer/Covestro, Elastochem, Rhino Linings, Profoam, Barnhardt, Touch 'n Foam, Handi-Foam, Versi-Foam, etc.).
- type must be exactly "closed-cell" or "open-cell".
- summary: one short line (density, R-value, blowing agent or primary use).
- manufacturerSite: the manufacturer's product page or homepage URL if you are confident; otherwise null.
- If nothing matches, return an empty list.`;

    const { text } = await generateText({
      model,
      prompt: `${prompt}

Respond with JSON only, no prose: {"products":[{"brand":"","product":"","type":"closed-cell","summary":"","manufacturerSite":null}]}`,
    });

    const parsed = ResultSchema.safeParse(parseJsonLoose(text));
    if (!parsed.success) return [];
    return parsed.data.products.slice(0, 8).map((p) => ({
      brand: p.brand,
      product: p.product,
      type: (p.type?.toLowerCase().includes("open") ? "open-cell" : "closed-cell") as MarketProduct["type"],
      summary: p.summary ?? "",
      manufacturerSite: p.manufacturerSite || null,
    }));
  });
