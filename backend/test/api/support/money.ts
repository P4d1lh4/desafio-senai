export type Position = 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA';
export type Condition = 'APTO' | 'MAL_CONDICIONADO' | 'DOENTE';

export const POSITIONS: readonly Position[] = [
  'GOL',
  'ZAG',
  'LAT',
  'MEI',
  'ATA',
];
export const CONDITIONS: readonly Condition[] = [
  'APTO',
  'MAL_CONDICIONADO',
  'DOENTE',
];

export const ATTRIBUTES = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
] as const;

export type Attribute = (typeof ATTRIBUTES)[number];
export type Attributes = Record<Attribute, number>;

export const WEIGHTS: Record<Position, Attributes> = {
  GOL: {
    pace: 10,
    shooting: 0,
    passing: 20,
    dribbling: 0,
    defending: 40,
    physical: 30,
  },
  ZAG: {
    pace: 10,
    shooting: 0,
    passing: 15,
    dribbling: 0,
    defending: 45,
    physical: 30,
  },
  LAT: {
    pace: 25,
    shooting: 0,
    passing: 20,
    dribbling: 15,
    defending: 25,
    physical: 15,
  },
  MEI: {
    pace: 10,
    shooting: 15,
    passing: 35,
    dribbling: 25,
    defending: 5,
    physical: 10,
  },
  ATA: {
    pace: 20,
    shooting: 40,
    passing: 10,
    dribbling: 20,
    defending: 0,
    physical: 10,
  },
};

export const INITIAL_CASH = 30000;
export const PENALTY_CAP = 1000;
export const FEE_THRESHOLD = 3000;
export const SQUAD_LIMIT = 12;
export const CLUB_LIMIT = 20;
export const MAX_LOYALTY_DAYS = 1095;

export function divideRoundingHalfAway(
  numerator: number,
  denominator: number,
): number {
  const sign = numerator < 0 ? -1 : 1;
  const magnitude = Math.abs(numerator);
  return sign * Math.floor((2 * magnitude + denominator) / (2 * denominator));
}

export function cents(value: number): number {
  return Math.round(value * 100);
}

export function money(valueInCents: number): number {
  return valueInCents / 100;
}

export function overall(position: Position, attributes: Attributes): number {
  const weights = WEIGHTS[position];
  const sum = ATTRIBUTES.reduce(
    (total, attribute) => total + attributes[attribute] * weights[attribute],
    0,
  );
  return Math.floor((sum + 50) / 100);
}

function overallPartCents(overallValue: number): number {
  let part = 0;
  if (overallValue > 40) part += (Math.min(overallValue, 60) - 40) * 50;
  if (overallValue > 60) part += (Math.min(overallValue, 75) - 60) * 200;
  if (overallValue > 75) part += (overallValue - 75) * 600;
  return part;
}

export function baseValue(
  overallValue: number,
  potential: number,
  ageAtRegistration: number,
): number {
  let value = overallPartCents(overallValue);
  if (ageAtRegistration <= 21) {
    value = divideRoundingHalfAway(
      value * (100 + potential - overallValue),
      100,
    );
  }
  return Math.max(value, 100);
}

const CONDITION_DISCOUNT_HALF_POINTS: Record<Condition, number> = {
  APTO: 0,
  MAL_CONDICIONADO: 30,
  DOENTE: 60,
};

function conditionDiscountHalfPoints(
  condition: Condition,
  agility: number,
): number {
  const discount = CONDITION_DISCOUNT_HALF_POINTS[condition];
  if (discount === 0) return 0;
  if (agility >= 80) return discount / 2;
  if (agility <= 30) return discount + 20;
  return discount;
}

function ageAdjustmentHalfPoints(age: number): number {
  if (age <= 21) return 20;
  if (age <= 31) return 0;
  return -20;
}

export function marketValue(
  baseValueCents: number,
  condition: Condition,
  agility: number,
  age: number,
): number {
  const total = Math.max(
    ageAdjustmentHalfPoints(age) -
      conditionDiscountHalfPoints(condition, agility),
    -80,
  );
  const value = divideRoundingHalfAway(baseValueCents * (200 + total), 200);
  return Math.max(value, 100);
}

export function purchaseFee(valueCents: number): number {
  if (valueCents <= FEE_THRESHOLD) return 0;
  return divideRoundingHalfAway(valueCents * 5, 100);
}

export function purchaseCost(valueCents: number): number {
  return valueCents + purchaseFee(valueCents);
}

export function penaltyRate(remainingDays: number): number {
  if (remainingDays <= 0) return 0;
  if (remainingDays <= 30) return 5;
  if (remainingDays <= 180) return 10;
  return 20;
}

export function penalty(valueCents: number, remainingDays: number): number {
  const amount = divideRoundingHalfAway(
    valueCents * penaltyRate(remainingDays),
    100,
  );
  return Math.min(amount, PENALTY_CAP);
}

export function commission(profitCents: number): number {
  if (profitCents <= 0) return 0;
  const firstBand = Math.min(profitCents, 1000);
  const secondBand = Math.max(profitCents - 1000, 0);
  return divideRoundingHalfAway(firstBand * 10 + secondBand * 20, 100);
}

export interface SaleExpectation {
  value: number;
  purchaseValue: number;
  remainingDays: number;
  penaltyRate: number;
  penalty: number;
  profit: number;
  fee: number;
  cashChange: number;
  contractStatus: 'RESCINDIDO' | 'ENCERRADO';
}

export function sale(
  valueCents: number,
  purchaseValueCents: number,
  remainingDays: number,
): SaleExpectation {
  const penaltyCents = penalty(valueCents, remainingDays);
  const profitCents = valueCents - purchaseValueCents;
  const feeCents = commission(profitCents);
  return {
    value: money(valueCents),
    purchaseValue: money(purchaseValueCents),
    remainingDays,
    penaltyRate: penaltyRate(remainingDays),
    penalty: money(penaltyCents),
    profit: money(profitCents),
    fee: money(feeCents),
    cashChange: money(valueCents - penaltyCents - feeCents),
    contractStatus: penaltyCents > 0 ? 'RESCINDIDO' : 'ENCERRADO',
  };
}

export function alphabeticalKey(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function compareNames(a: string, b: string): number {
  const keyA = alphabeticalKey(a);
  const keyB = alphabeticalKey(b);
  if (keyA === keyB) return 0;
  return keyA < keyB ? -1 : 1;
}

export function positionRank(position: string): number {
  return POSITIONS.indexOf(position as Position);
}
