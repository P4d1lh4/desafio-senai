const BRASILIA_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})-03:00$/;
const BRASILIA_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

export function parseBrasiliaDateTime(text: string): Date | null {
  const match = BRASILIA_INPUT.exec(text);
  if (match === null) {
    return null;
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const wallClock = new Date(0);
  wallClock.setUTCFullYear(year, month - 1, day);
  wallClock.setUTCHours(hour, minute, 0, 0);
  const sameFields =
    wallClock.getUTCFullYear() === year &&
    wallClock.getUTCMonth() === month - 1 &&
    wallClock.getUTCDate() === day &&
    wallClock.getUTCHours() === hour &&
    wallClock.getUTCMinutes() === minute;
  return sameFields ? new Date(wallClock.getTime() + BRASILIA_OFFSET_MS) : null;
}

export function formatBrasiliaDateTime(instant: Date): string {
  const wallClock = new Date(instant.getTime() - BRASILIA_OFFSET_MS);
  const date = [
    pad(wallClock.getUTCFullYear(), 4),
    pad(wallClock.getUTCMonth() + 1),
    pad(wallClock.getUTCDate()),
  ].join('-');
  const time = [
    pad(wallClock.getUTCHours()),
    pad(wallClock.getUTCMinutes()),
    pad(wallClock.getUTCSeconds()),
  ].join(':');
  return `${date}T${time}-03:00`;
}

export function remainingDays(end: Date, now: Date): number {
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));
}
