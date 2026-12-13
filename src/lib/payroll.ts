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

export type EmployeePay = {
  employee: Employee;
  hours: number;
  regularHours: number;
  overtimeHours: number;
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
      if (sess.laborEntries?.length) {
        return sess.laborEntries.some((entry) => {
          if (entry.employeeId !== emp.id) return false;
          const start = new Date(entry.startedAt).getTime();
          const end = entry.endedAt ? new Date(entry.endedAt).getTime() : Date.now();
          return start < e && end > s;
        });
      }
      const t = new Date(sess.startedAt).getTime();
      return sess.currentSprayerId === emp.id && t >= s && t < e;
    });
    const hours = wk.reduce((sum, sess) => {
      const entries = sess.laborEntries?.filter((entry) => entry.employeeId === emp.id);
      if (!entries?.length) return sum + (sess.currentSprayerId === emp.id ? sessionHours(sess) : 0);
      return sum + entries.reduce((entrySum, entry) => {
        const start = new Date(entry.startedAt).getTime();
        const end = entry.endedAt ? new Date(entry.endedAt).getTime() : Date.now();
        const overlap = Math.max(0, Math.min(end, e) - Math.max(start, s));
        return entrySum + overlap / 36e5;
      }, 0);
    }, 0);
    if (emp.payType === "salary") {
      const weekly = (emp.annualSalary ?? 0) / 52;
      return { employee: emp, hours, regularHours: hours, overtimeHours: 0, gross: weekly, sessionCount: wk.length };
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
      gross: reg * rate + ot * otRate,
      sessionCount: wk.length,
    };
  });
}
