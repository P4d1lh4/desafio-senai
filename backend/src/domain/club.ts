import type { Cents } from './money';
import {
  accentInsensitiveKey,
  characterCount,
  compareAlphabetically,
  compareByNameThenId,
  countWords,
  isLetter,
  type Named,
} from './text';

export const CLUB_LIMITS = {
  nameLength: { min: 3, max: 60 },
  nameWords: { min: 2, max: 5 },
  maxClubs: 20,
  initialCash: 30000,
} as const;

const CLUB_NAME_CHARACTERS = /^[\p{L}\p{Mn} .-]+$/u;
const ACRONYM = /^[A-Z]{3}$/;

export function isValidClubName(name: string): boolean {
  const length = characterCount(name);
  const words = countWords(name);
  return (
    length >= CLUB_LIMITS.nameLength.min &&
    length <= CLUB_LIMITS.nameLength.max &&
    CLUB_NAME_CHARACTERS.test(name) &&
    words >= CLUB_LIMITS.nameWords.min &&
    words <= CLUB_LIMITS.nameWords.max
  );
}

export function normalizedClubName(name: string): string {
  return name.toLowerCase();
}

function isSubsequence(
  needle: readonly string[],
  haystack: readonly string[],
): boolean {
  let searchFrom = 0;
  return needle.every((character) => {
    searchFrom = haystack.indexOf(character, searchFrom) + 1;
    return searchFrom > 0;
  });
}

export function isAcronymOfName(acronym: string, name: string): boolean {
  if (!ACRONYM.test(acronym) || new Set(acronym).size === 1) {
    return false;
  }
  const [firstLetter, ...otherLetters] = [...accentInsensitiveKey(name)].filter(
    isLetter,
  );
  const [first, ...others] = acronym.toLowerCase();
  return first === firstLetter && isSubsequence(others, otherLetters);
}

export interface ClubFinances {
  readonly cash: Cents;
  readonly squadValue: Cents;
  readonly netWorth: Cents;
}

export function clubFinances(
  cash: Cents,
  marketValues: readonly Cents[],
): ClubFinances {
  const squadValue = marketValues.reduce((sum, value) => sum + value, 0);
  return { cash, squadValue, netWorth: cash + squadValue };
}

type RankedClub = Named & Pick<ClubFinances, 'netWorth'>;

export const CLUB_SORTS = {
  name: (left: RankedClub, right: RankedClub) =>
    compareAlphabetically(left.name, right.name),
  net_worth_asc: (left: RankedClub, right: RankedClub) =>
    left.netWorth - right.netWorth,
  net_worth_desc: (left: RankedClub, right: RankedClub) =>
    right.netWorth - left.netWorth,
} as const;
export type ClubSortKey = keyof typeof CLUB_SORTS;
export const CLUB_SORT_KEYS = Object.keys(CLUB_SORTS) as [
  ClubSortKey,
  ...ClubSortKey[],
];

export function sortClubs<Club extends RankedClub>(
  clubs: readonly Club[],
  sort: ClubSortKey,
): Club[] {
  return [...clubs].sort(
    (left, right) =>
      CLUB_SORTS[sort](left, right) || compareByNameThenId(left, right),
  );
}
