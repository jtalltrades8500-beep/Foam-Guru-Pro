export const JOB_REMINDER_TIME_ZONE = "America/Chicago";

export type JobReminderJob = {
  code: string;
  address: string;
  city: string;
  scope: string;
  scheduledFor: string;
};

function dateParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: JOB_REMINDER_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  return Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
}

export function getCentralDateKey(value: Date): string {
  const parts = dateParts(value);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function getNextCentralDateKey(value: Date): string {
  const parts = dateParts(value);
  const next = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) + 1),
  );
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

export function getCentralHour(value: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: JOB_REMINDER_TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(value),
  );
}

export function getGoogleMapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
}

export function normalizeUsPhone(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  const e164 = trimmed.startsWith("+")
    ? `+${digits}`
    : digits.length === 10
      ? `+1${digits}`
      : digits.length === 11 && digits.startsWith("1")
        ? `+${digits}`
        : "";
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

export function buildJobReminderSms(input: {
  job: JobReminderJob;
  customerName: string;
  mapsUrl: string;
}): string {
  const date = new Date(input.job.scheduledFor);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: JOB_REMINDER_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: JOB_REMINDER_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  const location = `${input.job.address}, ${input.job.city}`;
  return `${input.job.code} — ${input.customerName}\nTomorrow, ${day} at ${time}\n${input.job.scope}\n${location}\nOpen in Maps: ${input.mapsUrl}`;
}
