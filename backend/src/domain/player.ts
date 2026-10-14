import { pickBand, type Band } from './bands';
import { divideRounded, type Cents } from './money';
import { characterCount, compareByNameThenId, countWords } from './text';

export const POSITIONS = ['GOL', 'ZAG', 'LAT', 'MEI', 'ATA'] as const;
export type Position = (typeof POSITIONS)[number];

export const CONDITIONS = ['APTO', 'MAL_CONDICIONADO', 'DOENTE'] as const;
export type Condition = (typeof CONDITIONS)[number];

export const ATTRIBUTE_NAMES = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
] as const;
export type AttributeName = (typeof ATTRIBUTE_NAMES)[number];
export type Attributes = Readonly<Record<AttributeName, number>>;

export const PLAYER_LIMITS = {
  nameLength: { min: 3, max: 100 },
  minNameWords: 2,
  agility: { min: 1, max: 100 },
  age: { min: 16, max: 45 },
  attribute: { min: 1, max: 99 },
  potential: { min: 1, max: 99 },
  maxAttributeSum: 480,
  veteranAge: 35,
  veteranMaxAgility: 85,
  peakAge: 33,
} as const;

const DIGIT = /[0-9]/;
const PERCENT = 100;
const PERMILLE = 1000;
const MINIMUM_VALUE: Cents = 100;

const POSITION_WEIGHTS: Readonly<Record<Position, Attributes>> = {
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

const OVERALL_VALUE_TIERS = [
  { from: 41, to: 60, centsPerPoint: 50 },
  { from: 61, to: 75, centsPerPoint: 200 },
  { from: 76, to: 99, centsPerPoint: 600 },
] as const;

const YOUNG_PROMISE_MAX_AGE = 21;

const CONDITION_DISCOUNT_PERMILLE: Readonly<Record<Condition, number>> = {
  APTO: 0,
  MAL_CONDICIONADO: 150,
  DOENTE: 300,
};

const AGILITY_EFFECT_ON_DISCOUNT: readonly Band<
  (discount: number) => number
>[] = [
  { upTo: 30, value: (discount) => discount + 100 },
  { upTo: 79, value: (discount) => discount },
  { upTo: Infinity, value: (discount) => discount / 2 },
];

const AGE_ADJUSTMENT_PERMILLE: readonly Band<number>[] = [
  { upTo: YOUNG_PROMISE_MAX_AGE, value: 100 },
  { upTo: 31, value: 0 },
  { upTo: Infinity, value: -100 },
];

const MAX_TOTAL_DISCOUNT_PERMILLE = 400;

export interface PlayerProfile {
  readonly id: number;
  readonly name: string;
  readonly position: Position;
  readonly agility: number;
  readonly age: number;
  readonly condition: Condition;
  readonly baseValue: Cents;
  readonly attributes: Attributes;
  readonly potential: number;
  readonly clubId: number | null;
}

export interface ValuedPlayer extends PlayerProfile {
  readonly marketValue: Cents;
  readonly overall: number;
}

export function calculateOverall(
  position: Position,
  attributes: Attributes,
): number {
  const weights = POSITION_WEIGHTS[position];
  const weightedSum = ATTRIBUTE_NAMES.reduce(
    (sum, name) => sum + attributes[name] * weights[name],
    0,
  );
  return divideRounded(weightedSum, PERCENT);
}

export interface BaseValueInput {
  readonly overall: number;
  readonly potential: number;
  readonly age: number;
}

export function calculateBaseValue({
  overall,
  potential,
  age,
}: BaseValueInput): Cents {
  const overallPart = OVERALL_VALUE_TIERS.reduce(
    (sum, tier) =>
      sum +
      Math.max(0, Math.min(overall, tier.to) - tier.from + 1) *
        tier.centsPerPoint,
    0,
  );
  const value =
    age <= YOUNG_PROMISE_MAX_AGE
      ? divideRounded(overallPart * (PERCENT + potential - overall), PERCENT)
      : overallPart;
  return Math.max(value, MINIMUM_VALUE);
}

export interface MarketValueInput {
  readonly baseValue: Cents;
  readonly condition: Condition;
  readonly agility: number;
  readonly age: number;
}

function conditionDiscountPermille(
  condition: Condition,
  agility: number,
): number {
  const discount = CONDITION_DISCOUNT_PERMILLE[condition];
  if (condition === 'APTO') {
    return discount;
  }
  return pickBand(AGILITY_EFFECT_ON_DISCOUNT, agility)(discount);
}

export function calculateMarketValue({
  baseValue,
  condition,
  agility,
  age,
}: MarketValueInput): Cents {
  const totalPermille = Math.max(
    pickBand(AGE_ADJUSTMENT_PERMILLE, age) -
      conditionDiscountPermille(condition, agility),
    -MAX_TOTAL_DISCOUNT_PERMILLE,
  );
  const value = divideRounded(baseValue * (PERMILLE + totalPermille), PERMILLE);
  return Math.max(value, MINIMUM_VALUE);
}

export function valuePlayer<T extends PlayerProfile>(
  player: T,
): T & ValuedPlayer {
  return {
    ...player,
    marketValue: calculateMarketValue(player),
    overall: calculateOverall(player.position, player.attributes),
  };
}

export interface SquadOrdered {
  readonly id: number;
  readonly name: string;
  readonly position: Position;
}

export function compareSquadOrder(
  left: SquadOrdered,
  right: SquadOrdered,
): number {
  return (
    POSITIONS.indexOf(left.position) - POSITIONS.indexOf(right.position) ||
    compareByNameThenId(left, right)
  );
}

export function isValidPlayerName(name: string): boolean {
  const length = characterCount(name);
  return (
    length >= PLAYER_LIMITS.nameLength.min &&
    length <= PLAYER_LIMITS.nameLength.max &&
    countWords(name) >= PLAYER_LIMITS.minNameWords &&
    !DIGIT.test(name)
  );
}

export function isAgilityAllowedForAge(agility: number, age: number): boolean {
  return (
    age < PLAYER_LIMITS.veteranAge || agility <= PLAYER_LIMITS.veteranMaxAgility
  );
}

export function attributeSum(attributes: Attributes): number {
  return ATTRIBUTE_NAMES.reduce((sum, name) => sum + attributes[name], 0);
}

export function isPotentialAllowed(
  potential: number,
  attributes: Attributes,
  age: number,
): boolean {
  const best = Math.max(...ATTRIBUTE_NAMES.map((name) => attributes[name]));
  return age >= PLAYER_LIMITS.peakAge ? potential === best : potential >= best;
}

export function isConditionChangeAllowed(
  from: Condition,
  to: Condition,
): boolean {
  return !(from === 'DOENTE' && to === 'APTO');
}
