import type { Employee, EmployeeTimeEntry, SessionLog } from "./store";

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
  days: number;
  sets: number;
  gross: number;
  sessionCount: number;
};

function overlapHours(startedAt: string, endedAt: string | undefined, weekStart: number, weekEnd: number): number {
  const start = new Date(startedAt).getTime();
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  return Math.max(0, Math.min(end, weekEnd) - Math.max(start, weekStart)) / 36e5;
}

function sessionEntriesForEmployee(session: SessionLog, employeeId: string) {
  return session.laborEntries?.filter((entry) => entry.employeeId === employeeId) ?? [];
}

function legacyEmployeeSessions(sessions: SessionLog[], employeeId: string, weekStart: number, weekEnd: number) {
  return sessions.filter((session) => {
    const entries = sessionEntriesForEmployee(session, employeeId);
    if (entries.length) {
      return entries.some((entry) => {
        const end = entry.endedAt ? new Date(entry.endedAt).getTime() : Date.now();
        return new Date(entry.startedAt).getTime() < weekEnd && end > weekStart;
      });
    }
    const start = new Date(session.startedAt).getTime();
    const end = session.endedAt ? new Date(session.endedAt).getTime() : Date.now();
    return session.currentSprayerId === employeeId && start < weekEnd && end > weekStart;
  });
}

function employeeSessionHours(sessions: SessionLog[], employeeId: string, weekStart: number, weekEnd: number) {
  return sessions.reduce((sum, session) => {
    const entries = sessionEntriesForEmployee(session, employeeId);
    if (entries.length) {
      return sum + entries.reduce(
        (entrySum, entry) => entrySum + overlapHours(entry.startedAt, entry.endedAt, weekStart, weekEnd),
        0,
      );
    }
    return session.currentSprayerId === employeeId
      ? sum + overlapHours(session.startedAt, session.endedAt, weekStart, weekEnd)
      : sum;
  }, 0);
}

export function computeWeeklyPay(
  employees: Employee[],
  sessions: SessionLog[],
  weekAnchor: Date,
  timeEntries: EmployeeTimeEntry[] = [],
): EmployeePay[] {
  const weekStart = startOfWeek(weekAnchor).getTime();
  const weekEnd = endOfWeek(weekAnchor).getTime();
  return employees.map((employee) => {
    const clockEntries = timeEntries.filter((entry) => {
      if (entry.employeeId !== employee.id) return false;
      const start = new Date(entry.clockedInAt).getTime();
      const end = entry.clockedOutAt ? new Date(entry.clockedOutAt).getTime() : Date.now();
      return start < weekEnd && end > weekStart;
    });
    const hasClockData = clockEntries.length > 0;
    const legacySessions = hasClockData
      ? []
      : legacyEmployeeSessions(sessions, employee.id, weekStart, weekEnd);
    const hours = hasClockData
      ? clockEntries.reduce((sum, entry) => sum + overlapHours(entry.clockedInAt, entry.clockedOutAt, weekStart, weekEnd), 0)
      : employeeSessionHours(legacySessions, employee.id, weekStart, weekEnd);
    const workedThisWeek = clockEntries.filter((entry) => {
      const start = new Date(entry.clockedInAt).getTime();
      return start >= weekStart && start < weekEnd;
    });
    const days = new Set(workedThisWeek.map((entry) => new Date(entry.clockedInAt).toLocaleDateString())).size;
    const sets = workedThisWeek.reduce((sum, entry) => sum + Math.max(0, entry.setsSprayed ?? 0), 0);

    if (employee.payType === "salary") {
      return {
        employee, hours, regularHours: hours, overtimeHours: 0, days, sets,
        gross: (employee.annualSalary ?? 0) / 52,
        sessionCount: hasClockData ? clockEntries.length : legacySessions.length,
      };
    }
    if (employee.payType === "daily") {
      return {
        employee, hours, regularHours: 0, overtimeHours: 0, days, sets,
        gross: days * (employee.dailyRate ?? 0),
        sessionCount: hasClockData ? clockEntries.length : legacySessions.length,
      };
    }
    if (employee.payType === "per_set") {
      return {
        employee, hours, regularHours: 0, overtimeHours: 0, days, sets,
        gross: sets * (employee.perSetRate ?? 0),
        sessionCount: hasClockData ? clockEntries.length : legacySessions.length,
      };
    }

    const regularHours = Math.min(40, hours);
    const overtimeHours = Math.max(0, hours - 40);
    const rate = employee.hourlyRate ?? 0;
    const overtimeRate = employee.overtimeRate ?? rate * 1.5;
    return {
      employee, hours, regularHours, overtimeHours, days, sets,
      gross: regularHours * rate + overtimeHours * overtimeRate,
      sessionCount: hasClockData ? clockEntries.length : legacySessions.length,
    };
  });
}
