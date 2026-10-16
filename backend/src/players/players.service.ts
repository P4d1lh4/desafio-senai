import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { findClub } from '../clubs/club.record';
import { BusinessRuleError } from '../domain/errors';
import {
  calculateBaseValue,
  calculateOverall,
  isConditionChangeAllowed,
  type Condition,
} from '../domain/player';
import { listPlayers, type PlayerPage } from '../domain/player-listing';
import { decimalFromCents } from '../prisma/columns';
import { PrismaService } from '../prisma/prisma.service';
import {
  findActivePlayer,
  lockPlayers,
  PLAYER_WITH_CLUB,
  toPlayerProfile,
  toPlayerView,
  type PlayerView,
} from './player.record';
import type {
  PlayerEdit,
  PlayerListQuery,
  PlayerRegistration,
} from './players.schemas';

function clubFilter({
  free,
  club_id: clubId,
}: PlayerListQuery): Prisma.PlayerWhereInput['clubId'] {
  if (clubId !== undefined) {
    return clubId;
  }
  if (free === undefined) {
    return undefined;
  }
  return free ? null : { not: null };
}

@Injectable()
export class PlayersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlayerListQuery): Promise<PlayerPage<PlayerView>> {
    if (query.club_id !== undefined) {
      await findClub(this.prisma, query.club_id);
    }
    const records = await this.prisma.player.findMany({
      where: {
        deletedAt: null,
        position: query.position,
        condition: query.condition,
        clubId: clubFilter(query),
        age: { gte: query.min_age, lte: query.max_age },
      },
      include: PLAYER_WITH_CLUB,
    });
    return listPlayers(records.map(toPlayerView), {
      search: query.search,
      minValue: query.min_value,
      maxValue: query.max_value,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    });
  }

  async create(registration: PlayerRegistration): Promise<PlayerView> {
    const { attributes, ...fields } = registration;
    const baseValue = calculateBaseValue({
      overall: calculateOverall(registration.position, attributes),
      potential: registration.potential,
      age: registration.age,
    });
    const record = await this.prisma.player.create({
      data: {
        ...fields,
        ...attributes,
        baseValue: decimalFromCents(baseValue),
      },
      include: PLAYER_WITH_CLUB,
    });
    return toPlayerView(record);
  }

  async findOne(id: number): Promise<PlayerView> {
    return toPlayerView(await findActivePlayer(this.prisma, id));
  }

  async update(id: number, edit: PlayerEdit): Promise<PlayerView> {
    return this.prisma.$transaction(async (tx) => {
      await lockPlayers(tx, [id]);
      const current = toPlayerProfile(await findActivePlayer(tx, id));
      if (edit.age < current.age) {
        throw new BusinessRuleError(
          `A idade não pode diminuir: o jogador tem ${current.age} anos.`,
        );
      }
      if (current.clubId !== null && edit.position !== current.position) {
        throw new BusinessRuleError(
          'Jogador com clube não pode mudar de posição.',
        );
      }
      const record = await tx.player.update({
        where: { id },
        data: edit,
        include: PLAYER_WITH_CLUB,
      });
      return toPlayerView(record);
    });
  }

  async changeCondition(id: number, condition: Condition): Promise<PlayerView> {
    return this.prisma.$transaction(async (tx) => {
      await lockPlayers(tx, [id]);
      const stored = await findActivePlayer(tx, id);
      const current = toPlayerProfile(stored);
      if (current.condition === condition) {
        return toPlayerView(stored);
      }
      if (!isConditionChangeAllowed(current.condition, condition)) {
        throw new BusinessRuleError(
          `O jogador não pode passar de ${current.condition} direto para ${condition}.`,
        );
      }
      const record = await tx.player.update({
        where: { id },
        data: { condition },
        include: PLAYER_WITH_CLUB,
      });
      if (condition === 'DOENTE') {
        await tx.lineupSlot.deleteMany({ where: { playerId: id } });
      }
      return toPlayerView(record);
    });
  }

  async remove(id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockPlayers(tx, [id]);
      const player = await findActivePlayer(tx, id);
      if (player.clubId !== null) {
        throw new BusinessRuleError(
          'Só jogador livre pode ser excluído; este está no elenco de um clube.',
        );
      }
      await tx.player.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
    });
  }
}
