import type { Prisma } from '@prisma/client';
import { formatCents, type Cents } from '../domain/money';

const CENTS_PER_UNIT = 100;

export function centsFromDecimal(value: Prisma.Decimal): Cents {
  return value.mul(CENTS_PER_UNIT).toNumber();
}

export function decimalFromCents(cents: Cents): string {
  return formatCents(cents);
}

export function parseColumn<Value extends string>(
  values: readonly Value[],
  stored: string,
): Value {
  const value = values.find((candidate) => candidate === stored);
  if (value === undefined) {
    throw new Error(`Valor inesperado gravado no banco: "${stored}".`);
  }
  return value;
}
