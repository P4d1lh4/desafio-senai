import { matchResult, type MatchResult } from './match';
import { compareByNameThenId, type Named } from './text';

export interface ScoredMatch {
  readonly homeClubId: number;
  readonly awayClubId: number;
  readonly homeGoals: number;
  readonly awayGoals: number;
}

export interface Standing {
  readonly position: number;
  readonly clubId: number;
  readonly clubName: string;
  readonly played: number;
  readonly wins: number;
  readonly draws: number;
  readonly losses: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly goalDifference: number;
  readonly points: number;
}

type Outcome = 'wins' | 'draws' | 'losses';
type Side = 'home' | 'away';
type ClubRecord = Omit<Standing, 'position'>;

const OUTCOME_BY_SIDE: Readonly<
  Record<Side, Readonly<Record<MatchResult, Outcome>>>
> = {
  home: { MANDANTE: 'wins', EMPATE: 'draws', VISITANTE: 'losses' },
  away: { MANDANTE: 'losses', EMPATE: 'draws', VISITANTE: 'wins' },
};

const POINTS_PER_OUTCOME: Readonly<Record<Outcome, number>> = {
  wins: 3,
  draws: 1,
  losses: 0,
};

interface ClubScore {
  readonly outcome: Outcome;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
}

function scoreFor(clubId: number, match: ScoredMatch): ClubScore | null {
  const result = matchResult(match.homeGoals, match.awayGoals);
  if (match.homeClubId === clubId) {
    return {
      outcome: OUTCOME_BY_SIDE.home[result],
      goalsFor: match.homeGoals,
      goalsAgainst: match.awayGoals,
    };
  }
  if (match.awayClubId === clubId) {
    return {
      outcome: OUTCOME_BY_SIDE.away[result],
      goalsFor: match.awayGoals,
      goalsAgainst: match.homeGoals,
    };
  }
  return null;
}

function recordOf(club: Named, matches: readonly ScoredMatch[]): ClubRecord {
  const empty: ClubRecord = {
    clubId: club.id,
    clubName: club.name,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
  };
  return matches.reduce((record, match) => {
    const score = scoreFor(club.id, match);
    if (score === null) {
      return record;
    }
    const { outcome } = score;
    const goalsFor = record.goalsFor + score.goalsFor;
    const goalsAgainst = record.goalsAgainst + score.goalsAgainst;
    return {
      ...record,
      played: record.played + 1,
      [outcome]: record[outcome] + 1,
      goalsFor,
      goalsAgainst,
      goalDifference: goalsFor - goalsAgainst,
      points: record.points + POINTS_PER_OUTCOME[outcome],
    };
  }, empty);
}

function compareRecords(left: ClubRecord, right: ClubRecord): number {
  return (
    right.points - left.points ||
    right.goalDifference - left.goalDifference ||
    right.goalsFor - left.goalsFor ||
    compareByNameThenId(
      { id: left.clubId, name: left.clubName },
      { id: right.clubId, name: right.clubName },
    )
  );
}

export function rankStandings(
  clubs: readonly Named[],
  matches: readonly ScoredMatch[],
): Standing[] {
  return clubs
    .map((club) => recordOf(club, matches))
    .sort(compareRecords)
    .map((record, index) => ({ position: index + 1, ...record }));
}
