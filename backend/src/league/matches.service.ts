import { Injectable } from '@nestjs/common';
import { Prisma, type Club } from '@prisma/client';
import { findClub } from '../clubs/club.record';
import { BusinessRuleError, NotFoundError } from '../domain/errors';
import {
  FORMATION_NAMES,
  formTeam,
  isLineupComplete,
  playMatch,
  type Formation,
  type MatchTeam,
} from '../domain/match';
import { toPlayerProfile } from '../players/player.record';
import { parseColumn } from '../prisma/columns';
import { PrismaService } from '../prisma/prisma.service';
import type { MatchesQuery, MatchRequest } from './league.schemas';
import {
  MATCH_WITH_CLUBS,
  MATCH_WITH_DUELS,
  toDuelRow,
  toMatchDetails,
  toMatchSummary,
  type MatchDetails,
  type MatchSummary,
} from './match.record';

// Em READ COMMITTED, cada SELECT da partida veria um momento do banco: a formação de antes de uma
// escalação nova, ou o titular ainda na escalação e já DOENTE na leitura seguinte.
const ONE_SNAPSHOT = {
  isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
};

interface Lineup {
  readonly formation: Formation;
  readonly team: MatchTeam;
}

async function loadLineup(
  tx: Prisma.TransactionClient,
  club: Club,
): Promise<Lineup> {
  const slots = await tx.lineupSlot.findMany({
    where: { clubId: club.id },
    include: { player: true },
  });
  if (club.formation === null || !isLineupComplete(slots.length)) {
    throw new BusinessRuleError(
      `${club.name} não tem a escalação completa, com os 5 titulares.`,
    );
  }
  return {
    formation: parseColumn(FORMATION_NAMES, club.formation),
    team: formTeam(
      club.id,
      slots.map(({ player }) => toPlayerProfile(player)),
    ),
  };
}

@Injectable()
export class MatchesService {
  constructor(private readonly prisma: PrismaService) {}

  async play({
    home_club_id: homeClubId,
    away_club_id: awayClubId,
  }: MatchRequest): Promise<MatchDetails> {
    return this.prisma.$transaction(async (tx) => {
      const homeClub = await findClub(tx, homeClubId);
      const awayClub = await findClub(tx, awayClubId);
      const home = await loadLineup(tx, homeClub);
      const away = await loadLineup(tx, awayClub);
      const outcome = playMatch(home.team, away.team);
      const record = await tx.match.create({
        data: {
          homeClubId,
          awayClubId,
          homeGoals: outcome.homeGoals,
          awayGoals: outcome.awayGoals,
          homeFormation: home.formation,
          awayFormation: away.formation,
          playedAt: new Date(),
          duels: { create: outcome.duels.map(toDuelRow) },
        },
        include: MATCH_WITH_DUELS,
      });
      return toMatchDetails(record);
    }, ONE_SNAPSHOT);
  }

  async list({ club_id: clubId }: MatchesQuery): Promise<MatchSummary[]> {
    if (clubId !== undefined) {
      await findClub(this.prisma, clubId);
    }
    const records = await this.prisma.match.findMany({
      where:
        clubId === undefined
          ? undefined
          : { OR: [{ homeClubId: clubId }, { awayClubId: clubId }] },
      orderBy: [{ playedAt: 'desc' }, { id: 'desc' }],
      include: MATCH_WITH_CLUBS,
    });
    return records.map(toMatchSummary);
  }

  async findOne(id: number): Promise<MatchDetails> {
    const record = await this.prisma.match.findUnique({
      where: { id },
      include: MATCH_WITH_DUELS,
    });
    if (record === null) {
      throw new NotFoundError(`Partida ${id} não encontrada.`);
    }
    return toMatchDetails(record);
  }
}
