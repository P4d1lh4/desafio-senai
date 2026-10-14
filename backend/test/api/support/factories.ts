import { ATTRIBUTES, WEIGHTS, type Attributes, type Position } from './money';

export interface PlayerBody extends Attributes {
  name: string;
  position: Position;
  agility: number;
  age: number;
  potential: number;
}

export const MEIA_LUA: PlayerBody = {
  name: 'Meia Lua',
  position: 'MEI',
  agility: 85,
  age: 25,
  pace: 70,
  shooting: 68,
  passing: 82,
  dribbling: 79,
  defending: 55,
  physical: 64,
  potential: 86,
};

export function attributesForOverall(
  position: Position,
  overallValue: number,
): Attributes {
  const weights = WEIGHTS[position];
  const attributes = {} as Attributes;
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = weights[attribute] === 0 ? 1 : overallValue;
  }
  return attributes;
}

export interface PlayerSpec {
  name: string;
  position?: Position;
  overall: number;
  potential?: number;
  age?: number;
  agility?: number;
}

export function playerWithOverall(spec: PlayerSpec): PlayerBody {
  const position = spec.position ?? 'GOL';
  return {
    name: spec.name,
    position,
    agility: spec.agility ?? 50,
    age: spec.age ?? 25,
    potential: spec.potential ?? spec.overall,
    ...attributesForOverall(position, spec.overall),
  };
}

export interface DuelistSpec {
  name: string;
  position: Position;
  defending: number;
  attack?: number;
}

export function duelist(spec: DuelistSpec): PlayerBody {
  const attackAttribute: Record<Position, keyof Attributes> = {
    GOL: 'shooting',
    ZAG: 'dribbling',
    LAT: 'dribbling',
    MEI: 'passing',
    ATA: 'shooting',
  };
  const attributes: Attributes = {
    pace: 1,
    shooting: 1,
    passing: 1,
    dribbling: 1,
    defending: spec.defending,
    physical: 1,
  };
  if (spec.attack !== undefined) {
    attributes[attackAttribute[spec.position]] = spec.attack;
  }
  return {
    name: spec.name,
    position: spec.position,
    agility: 50,
    age: 25,
    potential: Math.max(...Object.values(attributes)),
    ...attributes,
  };
}

export function omit<T extends object>(
  value: T,
  field: keyof T,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => key !== field),
  );
}

export function jsonWithLiteral(
  body: object,
  field: string,
  literal: string,
): string {
  const marker = `__${field}__`;
  return JSON.stringify({ ...body, [field]: marker }).replace(
    `"${marker}"`,
    literal,
  );
}

export const CLUB_NAME_60 =
  'Bravos-do-Norte Associação-Desportiva-Cultural Nordestina FC';
