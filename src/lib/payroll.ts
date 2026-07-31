import type { Employee, SessionLog } from "./store";

export function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay(); // 0=Sun
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}
export function endOfWeek(d: Date): Date {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(s.getDate() + 7);
  return e;
}
export function fmtWeekRange(d: Date): string {
  const s = startOfWeek(d);
  const e = new Date(endOfWeek(d).getTime() - 1);
  const f = (x: Date) => x.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `${f(s)} – ${f(e)}, ${e.getFullYear()}`;
}

export function sessionHours(s: SessionLog): number {
  if (!s.endedAt) return 0;
  const ms = new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime();
  return Math.max(0, ms / 36e5);
}

function localDayKey(value: string): string {
  const d = new Date(value);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export type EmployeePay = {
  employee: Employee;
  hours: number;
  regularHours: number;
  overtimeHours: number;
  daysWorked: number;
  gross: number;
  sessionCount: number;
};

export function computeWeeklyPay(
  employees: Employee[],
  sessions: SessionLog[],
  weekAnchor: Date,
): EmployeePay[] {
  const s = startOfWeek(weekAnchor).getTime();
  const e = endOfWeek(weekAnchor).getTime();
  return employees.map((emp) => {
    const wk = sessions.filter((sess) => {
      if (sess.currentSprayerId !== emp.id) return false;
      const t = new Date(sess.startedAt).getTime();
      return t >= s && t < e;
    });
    const hours = wk.reduce((sum, x) => sum + sessionHours(x), 0);
    const daysWorked = new Set(wk.map((x) => localDayKey(x.startedAt))).size;

    if (emp.payType === "salary") {
      const weekly = (emp.annualSalary ?? 0) / 52;
      return { employee: emp, hours, regularHours: hours, overtimeHours: 0, daysWorked, gross: weekly, sessionCount: wk.length };
    }

    if (emp.payType === "daily") {
      return {
        employee: emp,
        hours,
        regularHours: hours,
        overtimeHours: 0,
        daysWorked,
        gross: daysWorked * (emp.dailyRate ?? 0),
        sessionCount: wk.length,
      };
    }

    const reg = Math.min(40, hours);
    const ot = Math.max(0, hours - 40);
    const rate = emp.hourlyRate ?? 0;
    const otRate = emp.overtimeRate ?? rate * 1.5;
    return {
      employee: emp,
      hours,
      regularHours: reg,
      overtimeHours: ot,
      daysWorked,
      gross: reg * rate + ot * otRate,
      sessionCount: wk.length,
    };
  });
}
