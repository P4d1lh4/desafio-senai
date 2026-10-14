export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const BRASILIA_OFFSET = 3 * HOUR;

export const RESPONSE_STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-03:00$/;

const pad = (value: number): string => String(value).padStart(2, '0');

function brasiliaParts(epochMs: number): string[] {
  const local = new Date(epochMs - BRASILIA_OFFSET);
  return [
    String(local.getUTCFullYear()).padStart(4, '0'),
    pad(local.getUTCMonth() + 1),
    pad(local.getUTCDate()),
    pad(local.getUTCHours()),
    pad(local.getUTCMinutes()),
    pad(local.getUTCSeconds()),
  ];
}

export function requestStamp(epochMs: number): string {
  const [year, month, day, hour, minute] = brasiliaParts(epochMs);
  return `${year}-${month}-${day}T${hour}:${minute}-03:00`;
}

export function responseStamp(epochMs: number): string {
  const [year, month, day, hour, minute, second] = brasiliaParts(epochMs);
  return `${year}-${month}-${day}T${hour}:${minute}:${second}-03:00`;
}

export function parseResponseStamp(stamp: string): number {
  if (!RESPONSE_STAMP.test(stamp)) {
    throw new Error(`data fora do formato das respostas (RN01): ${stamp}`);
  }
  return Date.parse(stamp);
}

export function floorMinute(epochMs: number): number {
  return Math.floor(epochMs / MINUTE) * MINUTE;
}

export function ceilMinute(epochMs: number): number {
  return Math.ceil(epochMs / MINUTE) * MINUTE;
}

export function remainingDays(endMs: number, nowMs: number): number {
  if (endMs <= nowMs) return 0;
  return Math.ceil((endMs - nowMs) / DAY);
}

export interface LoyaltyEnd {
  sent: string;
  expected: string;
  epochMs: number;
}

export function loyaltyEndAt(epochMs: number): LoyaltyEnd {
  const wholeMinute = floorMinute(epochMs);
  return {
    sent: requestStamp(wholeMinute),
    expected: responseStamp(wholeMinute),
    epochMs: wholeMinute,
  };
}

export function loyaltyEndFromNow(offsetMs: number): LoyaltyEnd {
  return loyaltyEndAt(floorMinute(Date.now()) + offsetMs);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
