import { z } from 'zod';
import {
  CLUB_LIMITS,
  CLUB_SORT_KEYS,
  isAcronymOfName,
  isValidClubName,
} from '../domain/club';
import { normalizedText } from '../http/schemas';

const { nameLength, nameWords } = CLUB_LIMITS;

export const createClubSchema = z
  .object({
    name: normalizedText().refine(
      isValidClubName,
      `deve ter de ${nameLength.min} a ${nameLength.max} caracteres e de ${nameWords.min} a ${nameWords.max} palavras, só com letras, espaços, hífen e ponto.`,
    ),
    acronym: z.string(),
  })
  .refine((club) => isAcronymOfName(club.acronym, club.name), {
    path: ['acronym'],
    message:
      'deve ter 3 letras maiúsculas de A a Z, não todas iguais, que aparecem no nome nessa ordem, começando pela primeira letra do nome.',
  });
export type ClubRegistration = z.output<typeof createClubSchema>;

export const listClubsQuerySchema = z.object({
  sort: z.enum(CLUB_SORT_KEYS).default('name'),
});
export type ClubListQuery = z.output<typeof listClubsQuerySchema>;
