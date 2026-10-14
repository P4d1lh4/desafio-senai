import { z } from 'zod';
import { FORMATION_NAMES, STARTERS_PER_TEAM } from '../domain/match';
import { bodyId, queryId } from '../http/schemas';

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

export const matchSchema = z
  .object({
    home_club_id: bodyId(),
    away_club_id: bodyId(),
  })
  .refine((match) => match.home_club_id !== match.away_club_id, {
    path: ['away_club_id'],
    message: 'deve ser diferente do mandante.',
  });
export type MatchRequest = z.output<typeof matchSchema>;

export const matchesQuerySchema = z.object({
  club_id: queryId().optional(),
});
export type MatchesQuery = z.output<typeof matchesQuerySchema>;
