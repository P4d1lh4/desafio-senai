import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { findClub } from '../clubs/club.record';
import { BusinessRuleError, NotFoundError } from '../domain/errors';
import {
  FORMATION_NAMES,
  fitsFormation,
  isLineupComplete,
  type Formation,
} from '../domain/match';
import { compareSquadOrder } from '../domain/player';
import {
  lockPlayers,
  PLAYER_WITH_CLUB,
  toPlayerView,
  type PlayerView,
} from '../players/player.record';
import { parseColumn } from '../prisma/columns';
import { PrismaService } from '../prisma/prisma.service';
import type { LineupChange } from './league.schemas';

export interface LineupView {
  readonly clubId: number;
  readonly formation: Formation | null;
  readonly complete: boolean;
  readonly players: readonly PlayerView[];
}

function lineupView(
  clubId: number,
  formation: Formation | null,
  players: readonly PlayerView[],
): LineupView {
  return {
    clubId,
    formation,
    complete: isLineupComplete(players.length),
    players: [...players].sort(compareSquadOrder),
  };
}

async function findStarters(
  tx: Prisma.TransactionClient,
  playerIds: readonly number[],
): Promise<PlayerView[]> {
  const records = await tx.player.findMany({
    where: { id: { in: [...playerIds] }, deletedAt: null },
    include: PLAYER_WITH_CLUB,
  });
  const missing = playerIds.find(
    (id) => !records.some((record) => record.id === id),
  );
  if (missing !== undefined) {
    throw new NotFoundError(`Jogador ${missing} não encontrado.`);
  }
  return records.map(toPlayerView);
}

function ensureCanStart(
  clubId: number,
  formation: Formation,
  starters: readonly PlayerView[],
): void {
  const outsider = starters.find((player) => player.clubId !== clubId);
  if (outsider !== undefined) {
    throw new BusinessRuleError(
      `${outsider.name} não é do elenco deste clube.`,
    );
  }
  const sick = starters.find((player) => player.condition === 'DOENTE');
  if (sick !== undefined) {
    throw new BusinessRuleError(
      `${sick.name} está DOENTE e não pode ser escalado.`,
    );
  }
  const positions = starters.map(({ position }) => position);
  if (!fitsFormation(positions, formation)) {
    throw new BusinessRuleError(
      `As posições dos titulares não fecham a formação ${formation} (1 GOL e os jogadores de linha de cada setor).`,
    );
  }
}

@Injectable()
export class LineupService {
  constructor(private readonly prisma: PrismaService) {}

  async replace(
    clubId: number,
    { formation, player_ids: playerIds }: LineupChange,
  ): Promise<LineupView> {
    return this.prisma.$transaction(async (tx) => {
      await findClub(tx, clubId);
      await lockPlayers(tx, playerIds);
      const starters = await findStarters(tx, playerIds);
      ensureCanStart(clubId, formation, starters);
      await tx.club.update({ where: { id: clubId }, data: { formation } });
      await tx.lineupSlot.deleteMany({ where: { clubId } });
      await tx.lineupSlot.createMany({
        data: playerIds.map((playerId) => ({ clubId, playerId })),
      });
      return lineupView(clubId, formation, starters);
    });
  }

  async find(clubId: number): Promise<LineupView> {
    const club = await findClub(this.prisma, clubId);
    const slots = await this.prisma.lineupSlot.findMany({
      where: { clubId },
      include: { player: { include: PLAYER_WITH_CLUB } },
    });
    const formation =
      club.formation === null
        ? null
        : parseColumn(FORMATION_NAMES, club.formation);
    return lineupView(
      clubId,
      formation,
      slots.map(({ player }) => toPlayerView(player)),
    );
  }
}
