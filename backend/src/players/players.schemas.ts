import { z } from 'zod';
import type { Cents } from '../domain/money';
import {
  attributeSum,
  CONDITIONS,
  isAgilityAllowedForAge,
  isPotentialAllowed,
  isValidPlayerName,
  PLAYER_LIMITS,
  POSITIONS,
  type Attributes,
} from '../domain/player';
import {
  hasRepeatedSortField,
  MAX_SORT_CRITERIA,
  PLAYER_SORT_KEYS,
  type PlayerSortKey,
} from '../domain/player-listing';
import { characterCount } from '../domain/text';
import { MAX_ID } from '../http/parse-id.pipe';
import {
  normalizedText,
  queryAmount,
  queryBoolean,
  queryId,
  queryInteger,
} from '../http/schemas';

const { agility, age, attribute, potential } = PLAYER_LIMITS;

const SEARCH_LENGTH = { min: 2, max: 100 };
const MAX_VALUE_FILTER: Cents = 55000;
const MAX_PAGE_LIMIT = 50;
const DEFAULT_PAGE_LIMIT = 10;
const DEFAULT_SORT: PlayerSortKey[] = ['name'];

function boundedInt(limits: { min: number; max: number }) {
  return z.int().min(limits.min).max(limits.max);
}

const editableFields = {
  name: normalizedText().refine(
    isValidPlayerName,
    `deve ter de ${PLAYER_LIMITS.nameLength.min} a ${PLAYER_LIMITS.nameLength.max} caracteres, pelo menos duas palavras e nenhum dígito.`,
  ),
  position: z.enum(POSITIONS),
  agility: boundedInt(agility),
  age: boundedInt(age),
};

const VETERAN_AGILITY_MESSAGE = `deve ser no máximo ${PLAYER_LIMITS.veteranMaxAgility} para jogadores com ${PLAYER_LIMITS.veteranAge} anos ou mais.`;

export const updatePlayerSchema = z
  .object(editableFields)
  .refine((player) => isAgilityAllowedForAge(player.agility, player.age), {
    path: ['agility'],
    message: VETERAN_AGILITY_MESSAGE,
  });
export type PlayerEdit = z.output<typeof updatePlayerSchema>;

export const createPlayerSchema = z
  .object({
    ...editableFields,
    pace: boundedInt(attribute),
    shooting: boundedInt(attribute),
    passing: boundedInt(attribute),
    dribbling: boundedInt(attribute),
    defending: boundedInt(attribute),
    physical: boundedInt(attribute),
    potential: boundedInt(potential),
  })
  .transform(
    ({ pace, shooting, passing, dribbling, defending, physical, ...rest }) => ({
      ...rest,
      attributes: {
        pace,
        shooting,
        passing,
        dribbling,
        defending,
        physical,
      } satisfies Attributes,
    }),
  )
  .refine((player) => isAgilityAllowedForAge(player.agility, player.age), {
    path: ['agility'],
    message: VETERAN_AGILITY_MESSAGE,
  })
  .refine(
    (player) =>
      attributeSum(player.attributes) <= PLAYER_LIMITS.maxAttributeSum,
    `a soma dos seis atributos não pode passar de ${PLAYER_LIMITS.maxAttributeSum}.`,
  )
  .refine(
    (player) =>
      isPotentialAllowed(player.potential, player.attributes, player.age),
    {
      path: ['potential'],
      message: `deve ser maior ou igual ao maior dos seis atributos e, com ${PLAYER_LIMITS.peakAge} anos ou mais, igual a ele.`,
    },
  );
export type PlayerRegistration = z.output<typeof createPlayerSchema>;

export const conditionChangeSchema = z.object({
  condition: z.enum(CONDITIONS),
});
export type ConditionChange = z.output<typeof conditionChangeSchema>;

function isOrderedRange(min?: number, max?: number): boolean {
  return min === undefined || max === undefined || min <= max;
}

export const listPlayersQuerySchema = z
  .object({
    search: normalizedText()
      .refine(
        (text) =>
          characterCount(text) >= SEARCH_LENGTH.min &&
          characterCount(text) <= SEARCH_LENGTH.max,
        `deve ter de ${SEARCH_LENGTH.min} a ${SEARCH_LENGTH.max} caracteres.`,
      )
      .optional(),
    position: z.enum(POSITIONS).optional(),
    condition: z.enum(CONDITIONS).optional(),
    free: queryBoolean().optional(),
    club_id: queryId().optional(),
    min_age: queryInteger(age.min, age.max).optional(),
    max_age: queryInteger(age.min, age.max).optional(),
    min_value: queryAmount(MAX_VALUE_FILTER).optional(),
    max_value: queryAmount(MAX_VALUE_FILTER).optional(),
    sort: z
      .string()
      .transform((text) => text.split(','))
      .pipe(
        z
          .array(z.enum(PLAYER_SORT_KEYS))
          .max(MAX_SORT_CRITERIA)
          .refine(
            (keys) => !hasRepeatedSortField(keys),
            'não pode repetir o campo de ordenação.',
          ),
      )
      .default(DEFAULT_SORT),
    page: queryInteger(1, MAX_ID).default(1),
    limit: queryInteger(1, MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  })
  .refine((query) => !(query.free === true && query.club_id !== undefined), {
    path: ['free'],
    message: 'free=true não combina com club_id.',
  })
  .refine((query) => isOrderedRange(query.min_age, query.max_age), {
    path: ['min_age'],
    message: 'não pode ser maior que max_age.',
  })
  .refine((query) => isOrderedRange(query.min_value, query.max_value), {
    path: ['min_value'],
    message: 'não pode ser maior que max_value.',
  });
export type PlayerListQuery = z.output<typeof listPlayersQuerySchema>;
