// Spray foam calculations. Demo formulas — real projects must use manufacturer TDS.

// Magnus formula for dew point in °F
export function dewPointF(ambientF: number, rhPct: number): number {
  const T = ((ambientF - 32) * 5) / 9;
  const a = 17.625;
  const b = 243.04;
  const alpha = Math.log(Math.max(1, rhPct) / 100) + (a * T) / (b + T);
  const dpC = (b * alpha) / (a - alpha);
  return dpC * (9 / 5) + 32;
}

export function boardFeet(lengthFt: number, widthFt: number, thicknessIn: number): number {
  return lengthFt * widthFt * thicknessIn;
}

export type Readiness = {
  status: "READY" | "CAUTION" | "DO_NOT_SPRAY";
  reasons: string[];
  dewPoint: number;
  spread: number;
};

export function evaluateReadiness(input: {
  ambientF: number;
  substrateF: number;
  rh: number;
  foamType: "open-cell" | "closed-cell";
  aHoseF: number;
  bHoseF: number;
  aPsi: number;
  bPsi: number;
}): Readiness {
  const dp = dewPointF(input.ambientF, input.rh);
  const spread = input.substrateF - dp;
  const reasons: string[] = [];
  let level: 0 | 1 | 2 = 0;

  if (spread < 5) {
    reasons.push(`Substrate is only ${spread.toFixed(1)}°F above dew point (need ≥ 5°F).`);
    level = 2;
  } else if (spread < 8) {
    reasons.push(`Substrate-to-dew-point spread is tight at ${spread.toFixed(1)}°F.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  } else {
    reasons.push(`Substrate is ${spread.toFixed(1)}°F above dew point — good margin.`);
  }

  const subMin = input.foamType === "closed-cell" ? 50 : 40;
  if (input.substrateF < subMin) {
    reasons.push(`Substrate ${input.substrateF}°F is below the ${subMin}°F minimum for ${input.foamType}.`);
    level = 2;
  }

  if (input.rh > 85) {
    reasons.push(`Ambient humidity ${input.rh}% is very high — expect adhesion issues.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }

  const hoseDelta = Math.abs(input.aHoseF - input.bHoseF);
  if (hoseDelta > 10) {
    reasons.push(`Hose temperature delta is ${hoseDelta}°F — should be within 10°F.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }
  if (input.aHoseF < 115 || input.bHoseF < 115) {
    reasons.push(`Hose temps below 115°F — most closed-cell products require 120–135°F.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }

  const psiDelta = Math.abs(input.aPsi - input.bPsi);
  if (psiDelta > 200) {
    reasons.push(`Static pressure delta ${psiDelta} psi is high — inspect strainers and pumps.`);
    level = 2;
  } else if (psiDelta > 100) {
    reasons.push(`Pressure delta ${psiDelta} psi is elevated — watch trigger dynamics.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }

  const status = level === 2 ? "DO_NOT_SPRAY" : level === 1 ? "CAUTION" : "READY";
  return { status, reasons, dewPoint: dp, spread };
}

export function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}
export function fmtNum(n: number, digits = 0) {
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}
export function fmtPct(n: number, digits = 0) {
  return `${n.toFixed(digits)}%`;
}

// Gable end area: triangle = ½ × base × peak height (per gable).
export function gableAreaSqFt(baseFt: number, peakHeightFt: number, count = 1): number {
  return 0.5 * Math.max(0, baseFt) * Math.max(0, peakHeightFt) * Math.max(0, count);
}

// ---------------------------------------------------------------------------
// Company financial defaults (owner-entered in Settings → Financials).
// Every calculator in the app reads from here so pricing stays consistent.
// ---------------------------------------------------------------------------

export type CompanyFinancials = {
  laborPerBfClosed: number;
  laborPerBfOpen: number;
  overheadPct: number;
  marginPct: number;
  taxPct: number;
  monthlyOverhead: number;
  avgMonthlyRevenue: number;
  crewCostPerHour: number;
  payrollBurdenPct: number;
  fuelPerGal: number;
  fuelGalPerJob: number;
  equipmentAllowancePerJob: number;
  mobilizationFee: number;
  minimumJobCharge: number;
  monthlyProfitTarget: number;
};

export const DEFAULT_FINANCIALS: CompanyFinancials = {
  laborPerBfClosed: 0.35,
  laborPerBfOpen: 0.18,
  overheadPct: 10,
  marginPct: 22,
  taxPct: 9.45,
  monthlyOverhead: 0,
  avgMonthlyRevenue: 0,
  crewCostPerHour: 0,
  payrollBurdenPct: 0,
  fuelPerGal: 0,
  fuelGalPerJob: 0,
  equipmentAllowancePerJob: 0,
  mobilizationFee: 0,
  minimumJobCharge: 0,
  monthlyProfitTarget: 45000,
};

/** Merge saved financials over defaults so older saved state keeps working. */
export function financialsOf(input?: Partial<CompanyFinancials> | null): CompanyFinancials {
  return { ...DEFAULT_FINANCIALS, ...(input ?? {}) };
}

export function laborRateFor(f: CompanyFinancials, foamType?: string): number {
  return foamType === "open-cell" ? f.laborPerBfOpen : f.laborPerBfClosed;
}

/** Overhead % implied by monthly fixed overhead ÷ average monthly revenue. */
export function suggestedOverheadPct(f: CompanyFinancials): number | null {
  if (f.avgMonthlyRevenue <= 0 || f.monthlyOverhead <= 0) return null;
  return (f.monthlyOverhead / f.avgMonthlyRevenue) * 100;
}

/** Fixed per-job direct costs (mobilization + fuel + equipment allowance). */
export function jobFees(f: CompanyFinancials): number {
  return f.mobilizationFee + f.equipmentAllowancePerJob + f.fuelPerGal * f.fuelGalPerJob;
}

/** Enforce the owner's minimum job charge on a computed bid total. */
export function applyMinimum(total: number, f: CompanyFinancials): number {
  return Math.max(total, f.minimumJobCharge);
}

export type PriceInputs = {
  boardFeet: number;

  bfPerSet: number;
  costPerSet: number;
  laborPerBf: number;
  overheadPct: number;
  marginPct: number;
  taxPct: number;
  /** Fixed per-job direct costs (mobilization, fuel, equipment). */
  feesPerJob?: number;
  /** Owner's minimum job charge, applied to the final total. */
  minimumTotal?: number;
};

export function priceEstimate(i: PriceInputs) {
  const sets = i.bfPerSet > 0 ? i.boardFeet / i.bfPerSet : 0;
  const materialCost = sets * i.costPerSet;
  const laborCost = i.boardFeet * i.laborPerBf;
  const fees = i.feesPerJob ?? 0;
  const subtotal = materialCost + laborCost + fees;
  const overheadAmt = subtotal * (i.overheadPct / 100);
  const withOverhead = subtotal + overheadAmt;
  const withMargin = i.marginPct < 100 ? withOverhead / (1 - i.marginPct / 100) : withOverhead;
  const marginAmt = withMargin - withOverhead;
  const taxAmt = withMargin * (i.taxPct / 100);
  const rawTotal = withMargin + taxAmt;
  const total = Math.max(rawTotal, i.minimumTotal ?? 0);
  return { sets, materialCost, laborCost, fees, subtotal, overheadAmt, withOverhead, withMargin, marginAmt, taxAmt, rawTotal, total, minimumApplied: total > rawTotal };
}

