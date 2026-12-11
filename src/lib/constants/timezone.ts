export const DEFAULT_TIMEZONE = "Asia/Kolkata";

/**
 * Returns YYYY-MM-DD in the configured IANA timezone.
 */
export function toZonedDateKey(date: Date, timeZone = DEFAULT_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Computes UTC Date bounds matching local midnight..end-of-day in `timeZone`.
 * Uses fixed +05:30 offset cleanly when timeZone is Asia/Kolkata, with generic fallback.
 */
export function getZonedDayBounds(
  referenceDate: Date,
  dayOffset = 0,
  timeZone = DEFAULT_TIMEZONE
): { start: Date; end: Date; dateKey: string } {
  const shifted = new Date(referenceDate.getTime() + dayOffset * 86_400_000);
  const dateKey = toZonedDateKey(shifted, timeZone);

  if (timeZone === "Asia/Kolkata") {
    const start = new Date(`${dateKey}T00:00:00.000+05:30`);
    const end = new Date(`${dateKey}T23:59:59.999+05:30`);
    return { start, end, dateKey };
  }

  const start = new Date(`${dateKey}T00:00:00.000Z`);
  const end = new Date(`${dateKey}T23:59:59.999Z`);
  return { start, end, dateKey };
}

export function getDaysUntil(
  target: Date | null,
  now = new Date(),
  timeZone = DEFAULT_TIMEZONE
): number | null {
  if (!target) return null;
  const startToday = getZonedDayBounds(now, 0, timeZone).start.getTime();
  const startTarget = getZonedDayBounds(target, 0, timeZone).start.getTime();
  return Math.round((startTarget - startToday) / 86_400_000);
}
