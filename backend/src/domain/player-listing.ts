import type { Cents } from './money';
import { POSITIONS, type ValuedPlayer } from './player';
import {
  compareAlphabetically,
  compareByNameThenId,
  containsIgnoringAccents,
} from './text';

type Comparator = (left: ValuedPlayer, right: ValuedPlayer) => number;

interface PlayerSort {
  readonly field: 'name' | 'value' | 'age' | 'position';
  readonly compare: Comparator;
}

export const PLAYER_SORTS = {
  name: {
    field: 'name',
    compare: (left, right) => compareAlphabetically(left.name, right.name),
  },
  value_asc: {
    field: 'value',
    compare: (left, right) => left.marketValue - right.marketValue,
  },
  value_desc: {
    field: 'value',
    compare: (left, right) => right.marketValue - left.marketValue,
  },
  age_asc: { field: 'age', compare: (left, right) => left.age - right.age },
  age_desc: { field: 'age', compare: (left, right) => right.age - left.age },
  position: {
    field: 'position',
    compare: (left, right) =>
      POSITIONS.indexOf(left.position) - POSITIONS.indexOf(right.position),
  },
} as const satisfies Record<string, PlayerSort>;

export type PlayerSortKey = keyof typeof PLAYER_SORTS;
export const PLAYER_SORT_KEYS = Object.keys(PLAYER_SORTS) as [
  PlayerSortKey,
  ...PlayerSortKey[],
];
export const MAX_SORT_CRITERIA = 2;

export function hasRepeatedSortField(keys: readonly PlayerSortKey[]): boolean {
  const fields = keys.map((key) => PLAYER_SORTS[key].field);
  return new Set(fields).size !== fields.length;
}

export interface PlayerListCriteria {
  readonly search?: string;
  readonly minValue?: Cents;
  readonly maxValue?: Cents;
  readonly sort: readonly PlayerSortKey[];
  readonly page: number;
  readonly limit: number;
}

export interface PlayerPage<Player> {
  readonly items: Player[];
  readonly page: number;
  readonly limit: number;
  readonly totalItems: number;
  readonly totalPages: number;
}

function matchesCriteria(
  player: ValuedPlayer,
  { search, minValue = 0, maxValue = Infinity }: PlayerListCriteria,
): boolean {
  return (
    (search === undefined || containsIgnoringAccents(player.name, search)) &&
    player.marketValue >= minValue &&
    player.marketValue <= maxValue
  );
}

function comparatorFor(sort: readonly PlayerSortKey[]): Comparator {
  const comparators = sort.map((key) => PLAYER_SORTS[key].compare);
  return (left, right) =>
    comparators.reduce(
      (result, compare) => result || compare(left, right),
      0,
    ) || compareByNameThenId(left, right);
}

export function listPlayers<Player extends ValuedPlayer>(
  players: readonly Player[],
  criteria: PlayerListCriteria,
): PlayerPage<Player> {
  const matching = players
    .filter((player) => matchesCriteria(player, criteria))
    .sort(comparatorFor(criteria.sort));
  const start = (criteria.page - 1) * criteria.limit;
  return {
    items: matching.slice(start, start + criteria.limit),
    page: criteria.page,
    limit: criteria.limit,
    totalItems: matching.length,
    totalPages: Math.ceil(matching.length / criteria.limit),
  };
}
