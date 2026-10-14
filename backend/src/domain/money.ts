export type Cents = number;

const CENTS_PER_UNIT = 100;
const AMOUNT = /^(-?)(\d+)(?:\.(\d{1,2}))?$/;

export function divideRounded(numerator: number, denominator: number): number {
  const magnitude = Math.abs(numerator);
  const remainder = magnitude % denominator;
  const quotient = (magnitude - remainder) / denominator;
  const rounded = remainder * 2 >= denominator ? quotient + 1 : quotient;
  return numerator < 0 ? -rounded : rounded;
}

export function parseAmount(text: string): Cents | null {
  const match = AMOUNT.exec(text);
  if (match === null) {
    return null;
  }
  const [, sign, units, decimals = ''] = match;
  const cents =
    Number(units) * CENTS_PER_UNIT + Number(decimals.padEnd(2, '0'));
  return sign === '-' ? -cents : cents;
}

export function formatCents(cents: Cents, decimalSeparator = '.'): string {
  const magnitude = Math.abs(cents);
  const units = Math.floor(magnitude / CENTS_PER_UNIT);
  const decimals = String(magnitude % CENTS_PER_UNIT).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}${units}${decimalSeparator}${decimals}`;
}

export function centsToAmount(cents: Cents): number {
  return cents / CENTS_PER_UNIT;
}
