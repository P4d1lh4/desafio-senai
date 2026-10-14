import { z } from 'zod';
import { FORMATION_NAMES, STARTERS_PER_TEAM } from '../domain/match';
import { bodyId } from '../http/schemas';

export const lineupSchema = z.object({
  formation: z.enum(FORMATION_NAMES),
  player_ids: z
    .array(bodyId())
    .length(STARTERS_PER_TEAM)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'não pode repetir jogadores.',
    ),
});
export type LineupChange = z.output<typeof lineupSchema>;
