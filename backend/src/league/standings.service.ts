import { Injectable } from '@nestjs/common';
import { rankStandings, type Standing } from '../domain/standings';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StandingsService {
  constructor(private readonly prisma: PrismaService) {}

  async standings(): Promise<Standing[]> {
    const [clubs, matches] = await Promise.all([
      this.prisma.club.findMany({ select: { id: true, name: true } }),
      this.prisma.match.findMany({
        select: {
          homeClubId: true,
          awayClubId: true,
          homeGoals: true,
          awayGoals: true,
        },
      }),
    ]);
    return rankStandings(clubs, matches);
  }
}
