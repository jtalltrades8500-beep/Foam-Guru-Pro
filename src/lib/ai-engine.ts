// Rule-based diagnostics for Foam Guru AI. Demo content only — always
// defer to manufacturer TDS/SDS and equipment procedures in real work.

export type Diagnostic = {
  title: string;
  confidence: "low" | "medium" | "high";
  stopSpray?: boolean;
  causes: string[];
  immediateChecks: string[];
  escalation: string;
};

export type AiResponse = {
  summary: string;
  diagnostics: Diagnostic[];
  disclaimer: string;
};

const DISCLAIMER =
  "Demo guidance only. Always follow the foam manufacturer's technical data sheet (TDS), SDS, and your equipment manufacturer's procedures. Contact your supplier when unsure.";

export function askFoamGuru(prompt: string, ctx?: { foamType?: string; ambientF?: number; substrateF?: number; rh?: number; aPressure?: number; bPressure?: number; aHoseF?: number; bHoseF?: number }): AiResponse {
  const q = prompt.toLowerCase();
  const diagnostics: Diagnostic[] = [];

  if (q.includes("tacky") || q.includes("sticky") || q.includes("wet")) {
    diagnostics.push({
      title: "Tacky / uncured foam surface",
      confidence: "high",
      causes: [
        "Off-ratio spray (A-side rich or B-side rich)",
        "Component temperatures below TDS window",
        "Cold substrate pulling heat out of the reaction",
        "Contaminated or expired B-side (settled resin)",
        "Moisture on substrate or high ambient humidity",
      ],
      immediateChecks: [
        "Confirm A and B hose temperatures match the product's TDS window (typically 120–135°F).",
        "Verify A and B primary heater set points and actual dynamic pressures at trigger pull.",
        "Recirculate and mix B-side drum; check for stratification or crystallization.",
        "Measure substrate temperature and dew-point spread — aim for at least 5°F above dew point.",
      ],
      escalation: "If ratio is confirmed off after purge and equipment reset, stop spraying and contact your foam supplier before continuing the lift.",
    });
  }

  if (q.includes("pressure") || q.includes("psi") || q.includes("imbalance") || q.includes("delta")) {
    const delta = ctx?.aPressure && ctx?.bPressure ? Math.abs(ctx.aPressure - ctx.bPressure) : undefined;
    diagnostics.push({
      title: "Pressure imbalance between A and B",
      confidence: delta && delta > 200 ? "high" : "medium",
      stopSpray: delta ? delta > 200 : false,
      causes: [
        "Clogged Y-strainer or inlet filter on the low-pressure side",
        "Failing transfer pump on the low side (cavitation, worn seals)",
        "Frozen or restricted hose on the low-pressure side",
        "Sticking check valve in the proportioner",
        "Low drum level causing pump starvation",
      ],
      immediateChecks: [
        "Stop the trigger. Cycle the machine at low pressure and watch A vs B rise together.",
        "Inspect and clean both Y-strainers. Replace inlet screens if debris is present.",
        "Confirm both drums have adequate level and transfer pumps are pressurizing.",
        "Look for kinks, cold spots, or ice buildup on the low-side hose.",
      ],
      escalation: "If delta remains above 200 psi at trigger after strainers are clean, stop spraying — an off-ratio pass will cost more than the downtime.",
    });
  }

  if (q.includes("yield") || q.includes("board feet") || q.includes("gallon")) {
    diagnostics.push({
      title: "Yield below target",
      confidence: "medium",
      causes: [
        "Component temperatures too low — resin not fully expanding",
        "Lifts too thin or overworking a pass",
        "Substrate absorbing foam (unsealed sheathing, cavities)",
        "Off-ratio spray silently reducing rise",
        "Ambient below product's recommended window",
      ],
      immediateChecks: [
        "Verify hose and primary heaters are at TDS set point for 10+ minutes before spraying.",
        "Measure lift thickness — closed-cell target is typically 1–2\" per pass.",
        "Check substrate: unsealed OSB or wood framing will consume gallons.",
        "Compare theoretical board-feet-per-set to actual and log the delta by crew and product.",
      ],
      escalation: "If yield is >15% below theoretical across two consecutive jobs with the same product, open a ticket with your supplier for a product review.",
    });
  }

  if (q.includes("condition") || q.includes("today") || q.includes("dew") || q.includes("humidity") || q.includes("temperature")) {
    const substrate = ctx?.substrateF;
    const ambient = ctx?.ambientF;
    const rh = ctx?.rh;
    const dew = substrate !== undefined && ambient !== undefined && rh !== undefined ? Math.round(ambient - ((100 - rh) / 5)) : undefined;
    const spread = substrate !== undefined && dew !== undefined ? substrate - dew : undefined;
    diagnostics.push({
      title: "Spraying condition assessment",
      confidence: substrate && ambient && rh ? "high" : "low",
      stopSpray: spread !== undefined && spread < 5,
      causes: [
        substrate && substrate < 50 ? "Substrate below 50°F — most closed-cell products will underperform." : "Substrate temperature is in a workable range.",
        spread !== undefined ? `Substrate-to-dew-point spread is ${spread}°F (target ≥ 5°F).` : "Provide ambient temp, substrate temp, and RH for a dew-point spread calculation.",
        rh && rh > 85 ? "Very high ambient humidity — expect adhesion and surface issues." : "Humidity within a typical working range.",
      ],
      immediateChecks: [
        "Re-take substrate temperature at three points across the work area.",
        "Verify RH with a calibrated hygrometer, not just phone weather.",
        "If spread < 5°F, wait for conditions to improve or apply supplemental heat.",
      ],
      escalation: "Do not override the readiness check. Off-spec conditions are the #1 documented cause of callbacks.",
    });
  }

  if (diagnostics.length === 0) {
    diagnostics.push({
      title: "General spray foam guidance",
      confidence: "low",
      causes: ["Question did not match a known diagnostic pattern."],
      immediateChecks: [
        "Try asking about tacky foam, pressure imbalance, yield, or current spraying conditions.",
        "Include the foam product name and current readings for a better answer.",
      ],
      escalation: "For product-specific issues, contact your foam supplier's technical line.",
    });
  }

  const summary = diagnostics[0].stopSpray
    ? "Stop spraying and verify the checks below before continuing."
    : "Here's a diagnostic pass based on your prompt and current job context.";

  return { summary, diagnostics, disclaimer: DISCLAIMER };
}

export const SUGGESTED_PROMPTS = [
  "Why is my foam tacky?",
  "A-side is 250 psi lower than B-side",
  "Check today's spraying conditions",
  "How can I improve yield?",
];

export type KnowledgeArticle = {
  id: string;
  title: string;
  category: string;
  summary: string;
  body: string;
  tags: string[];
};

export const KNOWLEDGE: KnowledgeArticle[] = [
  {
    id: "off-ratio",
    title: "Off-ratio foam: what it means and how to catch it early",
    category: "Diagnostics",
    summary: "A-rich or B-rich passes look fine but fail QA. Catch it at the trigger, not after cure.",
    body: "Off-ratio spray occurs when the isocyanate (A) and resin (B) do not meet the manufacturer's 1:1 by volume target at trigger. Watch dynamic pressures at the gun, not static. A consistent >100 psi delta at trigger, or a delta that grows through the trigger pull, is your early warning. Test patch on plastic before restarting a lift.",
    tags: ["ratio", "quality", "trigger"],
  },
  {
    id: "tacky-foam",
    title: "Tacky or wet-looking foam on the wall",
    category: "Diagnostics",
    summary: "Almost always cold components, cold substrate, or off-ratio B-rich.",
    body: "Confirm hose temps are at TDS. Confirm substrate is above 50°F for most closed-cell products. Recirculate B for 10 minutes if the drum sat overnight. If a fresh test patch is still tacky at 5 minutes, stop and call the supplier.",
    tags: ["tacky", "cure", "temperature"],
  },
  {
    id: "poor-yield",
    title: "Poor yield: getting fewer board feet per set",
    category: "Production",
    summary: "Temperature, substrate absorption, and lift thickness are the top three causes.",
    body: "Closed-cell foam is rated by board feet per set at ideal conditions. Cold ambient, cold substrate, thin lifts, and unsealed cavities all silently reduce yield. Track actual vs theoretical per crew and per product — trends beat one-off numbers.",
    tags: ["yield", "cost", "coaching"],
  },
  {
    id: "pressure-imbalance",
    title: "Pressure imbalance at the proportioner",
    category: "Equipment",
    summary: "Y-strainer, transfer pump, or cold hose — in that order.",
    body: "Start with the cheapest fix: pull and clean both Y-strainers. Then verify transfer pump output on both drums. Cold hose sections restrict the low-side; check for kinks or ice in cold-weather work.",
    tags: ["pressure", "graco", "reactor"],
  },
  {
    id: "temp-window",
    title: "Ambient and substrate temperature windows",
    category: "Conditions",
    summary: "TDS is the source of truth — but 50–90°F substrate is a common closed-cell range.",
    body: "Manufacturer TDS defines the true window. Common closed-cell products expect substrate above 50°F. Open-cell is generally more forgiving on temperature but less forgiving on humidity. Always calculate dew-point spread on the substrate itself.",
    tags: ["temperature", "conditions", "tds"],
  },
  {
    id: "y-strainer",
    title: "Y-strainer and inlet filter maintenance",
    category: "Equipment",
    summary: "Clean at every drum change. It is the single highest-ROI maintenance task.",
    body: "Debris in the strainer starves the pump and is the most common cause of pressure imbalance on Graco Reactors. Clean at every drum change, replace screens quarterly, and log the service in your equipment record.",
    tags: ["maintenance", "graco"],
  },
  {
    id: "fusion-ap",
    title: "Fusion AP gun: daily and weekly maintenance",
    category: "Equipment",
    summary: "Front-end swap, side-seals, and air-cap cleaning keep the gun spraying true.",
    body: "Daily: purge, front-end wipe, air-cap clean. Weekly: side seal inspection, mix chamber inspection, o-ring check. Monthly: full rebuild kit. Log every rebuild against the gun's serial number.",
    tags: ["fusion", "gun", "maintenance"],
  },
  {
    id: "oc-vs-cc",
    title: "Open-cell vs closed-cell — when to recommend each",
    category: "Sales",
    summary: "Vapor, R-value, sound, and cost drive the choice.",
    body: "Closed-cell: higher R per inch, adds structural rigidity, water/vapor barrier at thickness, higher cost. Open-cell: lower R per inch, better sound damping, cheaper, needs a separate vapor strategy in humid climates. Louisiana attics almost always want closed-cell on the roof deck.",
    tags: ["sales", "spec", "climate"],
  },
];
