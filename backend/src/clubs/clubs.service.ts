import { Injectable } from '@nestjs/common';
import {
  CLUB_LIMITS,
  normalizedClubName,
  sortClubs,
  type ClubSortKey,
} from '../domain/club';
import { BusinessRuleError } from '../domain/errors';
import { decimalFromCents } from '../prisma/columns';
import { PrismaService } from '../prisma/prisma.service';
import {
  CLUB_WITH_PLAYERS,
  CLUB_WITH_SQUAD,
  clubNotFound,
  toClubDetails,
  toClubSummaryWithPlayers,
  type ClubDetails,
  type ClubSummary,
} from './club.record';
import type { ClubRegistration } from './clubs.schemas';

const CLUB_REGISTRATION_LOCK = 7_301;

@Injectable()
export class ClubsService {
  constructor(private readonly prisma: PrismaService) {}

  async create({ name, acronym }: ClubRegistration): Promise<ClubSummary> {
    const normalizedName = normalizedClubName(name);
    return this.prisma.$transaction(async (tx) => {
      // A contagem de clubes não tem restrição no banco: o lock serializa os cadastros simultâneos.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${CLUB_REGISTRATION_LOCK})`;
      if ((await tx.club.count()) >= CLUB_LIMITS.maxClubs) {
        throw new BusinessRuleError(
          `A liga já tem o máximo de ${CLUB_LIMITS.maxClubs} clubes.`,
        );
      }
      if (await tx.club.findUnique({ where: { normalizedName } })) {
        throw new BusinessRuleError(`Já existe um clube com o nome "${name}".`);
      }
      if (await tx.club.findUnique({ where: { acronym } })) {
        throw new BusinessRuleError(
          `Já existe um clube com a sigla ${acronym}.`,
        );
      }
      const record = await tx.club.create({
        data: {
          name,
          normalizedName,
          acronym,
          cash: decimalFromCents(CLUB_LIMITS.initialCash),
        },
        include: CLUB_WITH_PLAYERS,
      });
      return toClubSummaryWithPlayers(record);
    });
  }

  async list(sort: ClubSortKey): Promise<ClubSummary[]> {
    const records = await this.prisma.club.findMany({
      include: CLUB_WITH_PLAYERS,
    });
    return sortClubs(records.map(toClubSummaryWithPlayers), sort);
  }

  async findOne(id: number): Promise<ClubDetails> {
    const record = await this.prisma.club.findUnique({
      where: { id },
      include: CLUB_WITH_SQUAD,
    });
    if (record === null) {
      throw clubNotFound(id);
    }
    return toClubDetails(record, new Date());
  }
}
