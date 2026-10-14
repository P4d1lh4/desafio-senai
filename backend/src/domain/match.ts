import { divideRounded } from './money';
import {
  compareSquadOrder,
  type AttributeName,
  type Attributes,
  type Condition,
  type Position,
} from './player';

export const FORMATIONS = {
  '3-1': { defense: 3, midfield: 0, attack: 1 },
  '2-2': { defense: 2, midfield: 0, attack: 2 },
  '2-1-1': { defense: 2, midfield: 1, attack: 1 },
  '1-2-1': { defense: 1, midfield: 2, attack: 1 },
} as const;
export type Formation = keyof typeof FORMATIONS;
export const FORMATION_NAMES = Object.keys(FORMATIONS) as [
  Formation,
  ...Formation[],
];

export const STARTERS_PER_TEAM = 5;

type Slot = 'goalkeeper' | keyof (typeof FORMATIONS)[Formation];
export type LinePosition = Exclude<Position, 'GOL'>;
export type PlayableCondition = Exclude<Condition, 'DOENTE'>;
export type MatchResult = 'MANDANTE' | 'VISITANTE' | 'EMPATE';

const SLOT_BY_POSITION: Readonly<Record<Position, Slot>> = {
  GOL: 'goalkeeper',
  ZAG: 'defense',
  LAT: 'defense',
  MEI: 'midfield',
  ATA: 'attack',
};

const ATTACK_ATTRIBUTE: Readonly<Record<LinePosition, AttributeName>> = {
  ZAG: 'dribbling',
  LAT: 'dribbling',
  MEI: 'passing',
  ATA: 'shooting',
};
const DEFENSE_ATTRIBUTE: AttributeName = 'defending';

const PERCENT = 100;
const MATCH_FITNESS_PERCENT: Readonly<Record<PlayableCondition, number>> = {
  APTO: 100,
  MAL_CONDICIONADO: 85,
};

const GOALKEEPER = 'goalkeeper';
const DUEL_PAIRINGS: readonly {
  readonly attacker: number;
  readonly defender: number | typeof GOALKEEPER;
}[] = [
  { attacker: 3, defender: GOALKEEPER },
  { attacker: 2, defender: 0 },
  { attacker: 1, defender: 1 },
];

const RESULT_BY_GOAL_BALANCE: Readonly<Record<number, MatchResult>> = {
  1: 'MANDANTE',
  0: 'EMPATE',
  [-1]: 'VISITANTE',
};

export function fitsFormation(
  positions: readonly Position[],
  formation: Formation,
): boolean {
  const required: Readonly<Record<Slot, number>> = {
    goalkeeper: 1,
    ...FORMATIONS[formation],
  };
  const slots = positions.map((position) => SLOT_BY_POSITION[position]);
  return (Object.keys(required) as Slot[]).every(
    (slot) =>
      slots.filter((filled) => filled === slot).length === required[slot],
  );
}

export function isLineupComplete(starterCount: number): boolean {
  return starterCount === STARTERS_PER_TEAM;
}

export interface Starter {
  readonly id: number;
  readonly name: string;
  readonly position: Position;
  readonly condition: Condition;
  readonly attributes: Attributes;
}

interface MatchPlayer extends Starter {
  readonly condition: PlayableCondition;
}

interface LinePlayer extends MatchPlayer {
  readonly position: LinePosition;
}

export interface MatchTeam {
  readonly clubId: number;
  readonly goalkeeper: MatchPlayer;
  readonly linePlayers: readonly LinePlayer[];
}

function isPlayable(starter: Starter): starter is MatchPlayer {
  return starter.condition !== 'DOENTE';
}

function isLinePlayer(player: MatchPlayer): player is LinePlayer {
  return player.position !== 'GOL';
}

export function formTeam(
  clubId: number,
  starters: readonly Starter[],
): MatchTeam {
  const notATeam = new Error(
    `A escalação do clube ${clubId} não forma um time.`,
  );
  if (!isLineupComplete(starters.length)) {
    throw notATeam;
  }
  const [goalkeeper, ...outfield] = [...starters].sort(compareSquadOrder);
  const linePlayers = outfield.filter(isPlayable).filter(isLinePlayer);
  if (
    goalkeeper.position !== 'GOL' ||
    !isPlayable(goalkeeper) ||
    linePlayers.length !== outfield.length
  ) {
    throw notATeam;
  }
  return { clubId, goalkeeper, linePlayers };
}

export function matchAttributeValue(
  player: MatchPlayer,
  attribute: AttributeName,
): number {
  return divideRounded(
    player.attributes[attribute] * MATCH_FITNESS_PERCENT[player.condition],
    PERCENT,
  );
}

export interface DuelSide {
  readonly playerId: number;
  readonly playerName: string;
  readonly position: Position;
  readonly condition: PlayableCondition;
  readonly attribute: AttributeName;
  readonly value: number;
}

export interface Duel {
  readonly order: number;
  readonly attackingClubId: number;
  readonly attacker: DuelSide;
  readonly defender: DuelSide;
  readonly goal: boolean;
}

export interface MatchOutcome {
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly result: MatchResult;
  readonly duels: readonly Duel[];
}

function duelSide(player: MatchPlayer, attribute: AttributeName): DuelSide {
  return {
    playerId: player.id,
    playerName: player.name,
    position: player.position,
    condition: player.condition,
    attribute,
    value: matchAttributeValue(player, attribute),
  };
}

function attackDuels(
  attacking: MatchTeam,
  defending: MatchTeam,
  firstOrder: number,
): Duel[] {
  return DUEL_PAIRINGS.map((pairing, index) => {
    const attackerPlayer = attacking.linePlayers[pairing.attacker];
    const defenderPlayer =
      pairing.defender === GOALKEEPER
        ? defending.goalkeeper
        : defending.linePlayers[pairing.defender];
    const attacker = duelSide(
      attackerPlayer,
      ATTACK_ATTRIBUTE[attackerPlayer.position],
    );
    const defender = duelSide(defenderPlayer, DEFENSE_ATTRIBUTE);
    return {
      order: firstOrder + index,
      attackingClubId: attacking.clubId,
      attacker,
      defender,
      goal: attacker.value > defender.value,
    };
  });
}

export function matchResult(homeGoals: number, awayGoals: number): MatchResult {
  return RESULT_BY_GOAL_BALANCE[Math.sign(homeGoals - awayGoals)];
}

function goalsOf(duels: readonly Duel[]): number {
  return duels.filter(({ goal }) => goal).length;
}

export function playMatch(home: MatchTeam, away: MatchTeam): MatchOutcome {
  const homeAttacks = attackDuels(home, away, 1);
  const awayAttacks = attackDuels(away, home, homeAttacks.length + 1);
  const homeGoals = goalsOf(homeAttacks);
  const awayGoals = goalsOf(awayAttacks);
  return {
    homeGoals,
    awayGoals,
    result: matchResult(homeGoals, awayGoals),
    duels: [...homeAttacks, ...awayAttacks],
  };
}
