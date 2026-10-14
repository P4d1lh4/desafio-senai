import { formatBrasiliaDateTime } from '../domain/datetime';
import type {
  Duel,
  DuelSide,
  Formation,
  MatchResult,
  PlayableCondition,
} from '../domain/match';
import type { AttributeName, Position } from '../domain/player';
import type { Standing } from '../domain/standings';
import type { MatchDetails, MatchSide, MatchSummary } from './match.record';

interface MatchSideResponse {
  club_id: number;
  club_name: string;
  formation: Formation;
  goals: number;
}

interface DuelSideResponse {
  player_id: number;
  player_name: string;
  position: Position;
  condition: PlayableCondition;
  attribute: AttributeName;
  value: number;
}

interface DuelResponse {
  order: number;
  attacking_club_id: number;
  attacker: DuelSideResponse;
  defender: DuelSideResponse;
  goal: boolean;
}

export interface MatchSummaryResponse {
  id: number;
  played_at: string;
  home: MatchSideResponse;
  away: MatchSideResponse;
  result: MatchResult;
}

export interface MatchDetailsResponse extends MatchSummaryResponse {
  duels: DuelResponse[];
}

export interface StandingResponse {
  position: number;
  club_id: number;
  club_name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

function presentSide(side: MatchSide): MatchSideResponse {
  return {
    club_id: side.clubId,
    club_name: side.clubName,
    formation: side.formation,
    goals: side.goals,
  };
}

function presentDuelSide(side: DuelSide): DuelSideResponse {
  return {
    player_id: side.playerId,
    player_name: side.playerName,
    position: side.position,
    condition: side.condition,
    attribute: side.attribute,
    value: side.value,
  };
}

function presentDuel(duel: Duel): DuelResponse {
  return {
    order: duel.order,
    attacking_club_id: duel.attackingClubId,
    attacker: presentDuelSide(duel.attacker),
    defender: presentDuelSide(duel.defender),
    goal: duel.goal,
  };
}

export function presentMatchSummary(match: MatchSummary): MatchSummaryResponse {
  return {
    id: match.id,
    played_at: formatBrasiliaDateTime(match.playedAt),
    home: presentSide(match.home),
    away: presentSide(match.away),
    result: match.result,
  };
}

export function presentMatchDetails(match: MatchDetails): MatchDetailsResponse {
  return {
    ...presentMatchSummary(match),
    duels: match.duels.map(presentDuel),
  };
}

export function presentStanding(standing: Standing): StandingResponse {
  return {
    position: standing.position,
    club_id: standing.clubId,
    club_name: standing.clubName,
    played: standing.played,
    wins: standing.wins,
    draws: standing.draws,
    losses: standing.losses,
    goals_for: standing.goalsFor,
    goals_against: standing.goalsAgainst,
    goal_difference: standing.goalDifference,
    points: standing.points,
  };
}
