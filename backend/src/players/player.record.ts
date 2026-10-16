import { Prisma, type Player } from '@prisma/client';
import { NotFoundError } from '../domain/errors';
import {
  CONDITIONS,
  POSITIONS,
  valuePlayer,
  type PlayerProfile,
  type ValuedPlayer,
} from '../domain/player';
import { centsFromDecimal, parseColumn } from '../prisma/columns';

export const PLAYER_WITH_CLUB = {
  club: { select: { name: true, acronym: true } },
} satisfies Prisma.PlayerInclude;

export type PlayerRecord = Prisma.PlayerGetPayload<{
  include: typeof PLAYER_WITH_CLUB;
}>;

export interface ClubTag {
  readonly name: string;
  readonly acronym: string;
}

export interface PlayerView extends ValuedPlayer {
  readonly club: ClubTag | null;
}

export function toPlayerProfile(record: Player): PlayerProfile {
  return {
    id: record.id,
    name: record.name,
    position: parseColumn(POSITIONS, record.position),
    agility: record.agility,
    age: record.age,
    condition: parseColumn(CONDITIONS, record.condition),
    baseValue: centsFromDecimal(record.baseValue),
    attributes: {
      pace: record.pace,
      shooting: record.shooting,
      passing: record.passing,
      dribbling: record.dribbling,
      defending: record.defending,
      physical: record.physical,
    },
    potential: record.potential,
    clubId: record.clubId,
  };
}

export function toPlayerView(record: PlayerRecord): PlayerView {
  return { ...valuePlayer(toPlayerProfile(record)), club: record.club };
}

// Toda operação trava os jogadores antes do clube, em ordem crescente de id, para não haver deadlock.
// FOR NO KEY UPDATE é a trava do próprio UPDATE: barra as outras operações sobre o jogador, mas não
// a checagem de chave estrangeira dos duelos da partida, que roda em REPEATABLE READ.
export async function lockPlayers(
  tx: Prisma.TransactionClient,
  ids: readonly number[],
): Promise<void> {
  const ascending = [...ids].sort((a, b) => a - b);
  await tx.$queryRaw`SELECT id FROM jogadores WHERE id IN (${Prisma.join(ascending)}) ORDER BY id FOR NO KEY UPDATE`;
}

export async function findActivePlayer(
  db: Prisma.TransactionClient,
  id: number,
): Promise<PlayerRecord> {
  const record = await db.player.findFirst({
    where: { id, deletedAt: null },
    include: PLAYER_WITH_CLUB,
  });
  if (record === null) {
    throw new NotFoundError(`Jogador ${id} não encontrado.`);
  }
  return record;
}
