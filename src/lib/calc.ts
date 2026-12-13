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
  thresholds?: { dewPointSpreadF: number; pressureDeltaPsi: number; hoseDeltaF: number };
}): Readiness {
  const thresholds = input.thresholds ?? { dewPointSpreadF: 5, pressureDeltaPsi: 200, hoseDeltaF: 10 };
  const dp = dewPointF(input.ambientF, input.rh);
  const spread = input.substrateF - dp;
  const reasons: string[] = [];
  let level: 0 | 1 | 2 = 0;

  if (spread < thresholds.dewPointSpreadF) {
    reasons.push(`Substrate is only ${spread.toFixed(1)}°F above dew point (need ≥ ${thresholds.dewPointSpreadF}°F).`);
    level = 2;
  } else if (spread < thresholds.dewPointSpreadF + 3) {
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
  if (hoseDelta > thresholds.hoseDeltaF) {
    reasons.push(`Hose temperature delta is ${hoseDelta}°F — should be within ${thresholds.hoseDeltaF}°F.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }
  if (input.aHoseF < 115 || input.bHoseF < 115) {
    reasons.push(`Hose temps below 115°F — most closed-cell products require 120–135°F.`);
    level = Math.max(level, 1) as 0 | 1 | 2;
  }

  const psiDelta = Math.abs(input.aPsi - input.bPsi);
  if (psiDelta > thresholds.pressureDeltaPsi) {
    reasons.push(`Static pressure delta ${psiDelta} psi is high — inspect strainers and pumps.`);
    level = 2;
  } else if (psiDelta > thresholds.pressureDeltaPsi / 2) {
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
