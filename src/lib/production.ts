import type { FoamProduct, Job } from "@/lib/seed";
import type { Employee, EmployeeTimeEntry } from "@/lib/store";

export const GALLONS_PER_SET = 110;
export const PRODUCTION_VARIANCE_THRESHOLD = 0.1;

export type ProductionVariance = {
  percent: number;
  severity: "warn" | "critical";
  details: string[];
};

export function getProductionVariance(input: {
  job: Job;
  product: FoamProduct | undefined;
  employees: Employee[];
  timeEntries: EmployeeTimeEntry[];
}): ProductionVariance | null {
  const { job, product } = input;
  if (
    (job.status !== "in_progress" && job.status !== "completed") ||
    !product ||
    product.theoreticalBfPerSet <= 0 ||
    job.targetBoardFeet <= 0
  ) {
    return null;
  }

  const actualGallons = Math.max(0, job.gallonsUsed ?? 0);
  const targetSets = job.targetBoardFeet / product.theoreticalBfPerSet;
  const targetGallons = targetSets * GALLONS_PER_SET;
  const details: string[] = [];
  let maxVariance = 0;

  if (actualGallons > targetGallons * (1 + PRODUCTION_VARIANCE_THRESHOLD)) {
    const overage = actualGallons / targetGallons - 1;
    maxVariance = Math.max(maxVariance, overage);
    details.push(
      `${actualGallons.toFixed(1)} gal used vs ${targetGallons.toFixed(1)} gal estimated for ${targetSets.toFixed(1)} sets (${(overage * 100).toFixed(0)}% over target).`,
    );
  }

  const perSetEmployees = new Set(
    input.employees
      .filter((employee) => employee.payType === "per_set")
      .map((employee) => employee.id),
  );
  const jobEntries = input.timeEntries.filter(
    (entry) => entry.jobId === job.id && perSetEmployees.has(entry.employeeId),
  );
  if (jobEntries.length > 0) {
    const payrollSets = jobEntries.reduce(
      (sum, entry) => sum + Math.max(0, entry.setsSprayed ?? 0),
      0,
    );
    const gallonSetEquivalents = actualGallons / GALLONS_PER_SET;
    const largestCount = Math.max(payrollSets, gallonSetEquivalents);
    if (largestCount >= 1) {
      const difference = Math.abs(payrollSets - gallonSetEquivalents) / largestCount;
      if (difference > PRODUCTION_VARIANCE_THRESHOLD) {
        maxVariance = Math.max(maxVariance, difference);
        details.push(
          `${payrollSets} crew sets logged vs ${gallonSetEquivalents.toFixed(1)} set-equivalents from ${actualGallons.toFixed(1)} field gallons.`,
        );
      }
    }
  }

  const actualBoardFeet = Math.max(0, job.boardFeetInstalled ?? 0);
  if (actualGallons > 0 && actualBoardFeet > 0) {
    const expectedBoardFeet = (actualGallons / GALLONS_PER_SET) * product.theoreticalBfPerSet;
    const yieldRatio = actualBoardFeet / expectedBoardFeet;
    if (yieldRatio < 1 - PRODUCTION_VARIANCE_THRESHOLD) {
      const yieldLoss = 1 - yieldRatio;
      maxVariance = Math.max(maxVariance, yieldLoss);
      details.push(
        `${actualBoardFeet.toLocaleString()} bf installed vs ${Math.round(expectedBoardFeet).toLocaleString()} bf theoretical from ${actualGallons.toFixed(1)} gal (${(yieldRatio * 100).toFixed(0)}% yield).`,
      );
    }
  }

  if (details.length === 0) return null;
  return {
    percent: maxVariance * 100,
    severity: maxVariance >= 0.2 ? "critical" : "warn",
    details,
  };
}
