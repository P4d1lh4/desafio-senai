import type { MatchDuel, Prisma } from '@prisma/client';
import {
  FORMATION_NAMES,
  matchResult,
  type Duel,
  type DuelSide,
  type Formation,
  type MatchResult,
} from '../domain/match';
import { ATTRIBUTE_NAMES, POSITIONS } from '../domain/player';
import { parseColumn } from '../prisma/columns';

const PLAYABLE_CONDITIONS = ['APTO', 'MAL_CONDICIONADO'] as const;

export const MATCH_WITH_CLUBS = {
  homeClub: { select: { name: true } },
  awayClub: { select: { name: true } },
} satisfies Prisma.MatchInclude;

export const MATCH_WITH_DUELS = {
  ...MATCH_WITH_CLUBS,
  duels: { orderBy: { order: 'asc' } },
} satisfies Prisma.MatchInclude;

type MatchWithClubs = Prisma.MatchGetPayload<{
  include: typeof MATCH_WITH_CLUBS;
}>;
type MatchWithDuels = Prisma.MatchGetPayload<{
  include: typeof MATCH_WITH_DUELS;
}>;

export interface MatchSide {
  readonly clubId: number;
  readonly clubName: string;
  readonly formation: Formation;
  readonly goals: number;
}

export interface MatchSummary {
  readonly id: number;
  readonly playedAt: Date;
  readonly home: MatchSide;
  readonly away: MatchSide;
  readonly result: MatchResult;
}

export interface MatchDetails extends MatchSummary {
  readonly duels: readonly Duel[];
}

export function toDuelRow(
  duel: Duel,
): Prisma.MatchDuelUncheckedCreateWithoutMatchInput {
  return {
    order: duel.order,
    attackingClubId: duel.attackingClubId,
    attackerId: duel.attacker.playerId,
    defenderId: duel.defender.playerId,
    attackerName: duel.attacker.playerName,
    defenderName: duel.defender.playerName,
    attackerPosition: duel.attacker.position,
    defenderPosition: duel.defender.position,
    attackerCondition: duel.attacker.condition,
    defenderCondition: duel.defender.condition,
    attackAttribute: duel.attacker.attribute,
    defenseAttribute: duel.defender.attribute,
    attackValue: duel.attacker.value,
    defenseValue: duel.defender.value,
    goal: duel.goal,
  };
}

function duelSide(
  playerId: number,
  playerName: string,
  position: string,
  condition: string,
  attribute: string,
  value: number,
): DuelSide {
  return {
    playerId,
    playerName,
    position: parseColumn(POSITIONS, position),
    condition: parseColumn(PLAYABLE_CONDITIONS, condition),
    attribute: parseColumn(ATTRIBUTE_NAMES, attribute),
    value,
  };
}

function fromDuelRow(row: MatchDuel): Duel {
  return {
    order: row.order,
    attackingClubId: row.attackingClubId,
    attacker: duelSide(
      row.attackerId,
      row.attackerName,
      row.attackerPosition,
      row.attackerCondition,
      row.attackAttribute,
      row.attackValue,
    ),
    defender: duelSide(
      row.defenderId,
      row.defenderName,
      row.defenderPosition,
      row.defenderCondition,
      row.defenseAttribute,
      row.defenseValue,
    ),
    goal: row.goal,
  };
}

export function toMatchSummary(record: MatchWithClubs): MatchSummary {
  return {
    id: record.id,
    playedAt: record.playedAt,
    home: {
      clubId: record.homeClubId,
      clubName: record.homeClub.name,
      formation: parseColumn(FORMATION_NAMES, record.homeFormation),
      goals: record.homeGoals,
    },
    away: {
      clubId: record.awayClubId,
      clubName: record.awayClub.name,
      formation: parseColumn(FORMATION_NAMES, record.awayFormation),
      goals: record.awayGoals,
    },
    result: matchResult(record.homeGoals, record.awayGoals),
  };
}

export function toMatchDetails(record: MatchWithDuels): MatchDetails {
  return { ...toMatchSummary(record), duels: record.duels.map(fromDuelRow) };
}
