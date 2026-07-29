// AI-assisted estimate drafter. Takes a natural-language project description
// and returns structured areas + pricing knobs the estimate sheet can prefill.
import { createServerFn } from "@tanstack/react-start";
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const InputSchema = z.object({
  description: z.string().min(3),
  context: z
    .object({
      products: z.array(z.object({ id: z.string(), name: z.string(), type: z.string(), theoreticalBfPerSet: z.number(), costPerSet: z.number() })),
    })
    .optional(),
});

const AreaSchema = z.object({
  name: z.string().describe("Short area name e.g. 'Attic', 'Rim joists', 'Garage walls'."),
  lengthFt: z.number().describe("Length in feet."),
  widthFt: z.number().describe("Width (or height for walls) in feet."),
  thicknessIn: z.number().describe("Target foam thickness in inches."),
});

const DraftSchema = z.object({
  foamType: z.enum(["closed-cell", "open-cell"]),
  areas: z.array(AreaSchema),
  laborRatePerBf: z.number().describe("Labor cost per board foot in USD. Typical 0.25-0.55."),
  overheadPct: z.number().describe("Overhead percentage 5-20."),
  marginPct: z.number().describe("Target margin percentage 15-35."),
  taxPct: z.number().describe("Sales tax percentage. Louisiana ~9.45."),
  assumptions: z.string().describe("One-paragraph plain-language summary of what you assumed and why."),
  warnings: z.array(z.string()).describe("Callouts the estimator should verify (access, code minimums, ignition barrier, etc)."),
});

export type EstimateDraft = z.infer<typeof DraftSchema>;

const SYSTEM = `You are Foam Guru's estimating assistant for a Louisiana spray foam contractor.
Given a short project description, produce a structured estimate draft.

Rules of thumb (demo — verify against manufacturer TDS + local code):
- Attics / roof deck: closed-cell 2" min for vapor control, open-cell 5.5"+ for R-value.
- Walls (2x4): closed-cell 2", open-cell 3.5".
- Walls (2x6): closed-cell 2-3", open-cell 5.5".
- Rim joists / crawl: closed-cell 2-3".
- Metal buildings: closed-cell 2" typical.
- Louisiana climate zone 2/3 — high humidity, favor closed-cell for exterior envelopes.
- Labor per board foot: 0.30-0.45 typical; higher for tight/retrofit access.
- Overhead 10%, margin 22-28%, tax 9.45% (Lafayette Parish).

If the user gives sqft only, assume it's the footprint and set lengthFt/widthFt to plausible dimensions whose product equals the sqft (e.g. 40x30 for 1200 sqft). Split into multiple named areas when the scope implies it.
Warnings must include ignition barrier when closed-cell is in living space, and access/prep concerns when relevant.`;

export const draftEstimate = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3-flash-preview");

    const prompt = `Project: ${data.description}\n\nProduce a structured estimate draft. Keep areas focused (1-4 items).`;

    try {
      const { output } = await generateText({
        model,
        system: SYSTEM,
        prompt,
        output: Output.object({ schema: DraftSchema }),
      });
      return output;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        try {
          const parsed = JSON.parse(error.text ?? "{}");
          return DraftSchema.parse(parsed);
        } catch {
          throw new Error("AI returned a malformed draft. Please try again with more detail.");
        }
      }
      throw error;
    }
  });
