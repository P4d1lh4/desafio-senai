import type { Club, Prisma } from '@prisma/client';
import { clubFinances, type ClubFinances } from '../domain/club';
import { NotFoundError } from '../domain/errors';
import { contractTerms, type ContractTerms } from '../domain/market';
import type { Cents } from '../domain/money';
import { compareSquadOrder } from '../domain/player';
import {
  PLAYER_WITH_CLUB,
  toPlayerView,
  type PlayerView,
} from '../players/player.record';
import { centsFromDecimal } from '../prisma/columns';

export const CLUB_WITH_PLAYERS = {
  players: { include: PLAYER_WITH_CLUB },
} satisfies Prisma.ClubInclude;

export const CLUB_WITH_SQUAD = {
  players: {
    include: { ...PLAYER_WITH_CLUB, contracts: { where: { status: 'ATIVO' } } },
  },
} satisfies Prisma.ClubInclude;

type ClubWithPlayers = Prisma.ClubGetPayload<{
  include: typeof CLUB_WITH_PLAYERS;
}>;
type ClubWithSquad = Prisma.ClubGetPayload<{
  include: typeof CLUB_WITH_SQUAD;
}>;
type SquadRecord = ClubWithSquad['players'][number];

export interface ClubSummary extends ClubFinances {
  readonly id: number;
  readonly name: string;
  readonly acronym: string;
}

export interface ContractView extends ContractTerms {
  readonly purchaseValue: Cents;
  readonly loyaltyUntil: Date;
}

export interface SquadMember extends PlayerView {
  readonly contract: ContractView;
}

export interface ClubDetails extends ClubSummary {
  readonly players: readonly SquadMember[];
}

export function clubNotFound(id: number): NotFoundError {
  return new NotFoundError(`Clube ${id} não encontrado.`);
}

export async function findClub(
  db: Prisma.TransactionClient,
  id: number,
): Promise<Club> {
  const club = await db.club.findUnique({ where: { id } });
  if (club === null) {
    throw clubNotFound(id);
  }
  return club;
}

function toClubSummary(
  club: Club,
  players: readonly PlayerView[],
): ClubSummary {
  return {
    id: club.id,
    name: club.name,
    acronym: club.acronym,
    ...clubFinances(
      centsFromDecimal(club.cash),
      players.map(({ marketValue }) => marketValue),
    ),
  };
}

export function toClubSummaryWithPlayers(record: ClubWithPlayers): ClubSummary {
  return toClubSummary(record, record.players.map(toPlayerView));
}

function toSquadMember(record: SquadRecord, now: Date): SquadMember {
  const [contract] = record.contracts;
  if (contract === undefined) {
    throw new Error(
      `O jogador ${record.id} está no elenco sem contrato ATIVO.`,
    );
  }
  return {
    ...toPlayerView(record),
    contract: {
      purchaseValue: centsFromDecimal(contract.purchaseValue),
      loyaltyUntil: contract.loyaltyUntil,
      ...contractTerms(contract.loyaltyUntil, now),
    },
  };
}

export function toClubDetails(record: ClubWithSquad, now: Date): ClubDetails {
  const players = record.players
    .map((player) => toSquadMember(player, now))
    .sort(compareSquadOrder);
  return { ...toClubSummary(record, players), players };
}
