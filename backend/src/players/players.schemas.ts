import { z } from 'zod';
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
import { normalizedText } from '../http/schemas';

const { agility, age, attribute, potential } = PLAYER_LIMITS;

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
