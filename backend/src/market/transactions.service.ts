import { Injectable } from '@nestjs/common';
import { findClub } from '../clubs/club.record';
import {
  summarizeTransactions,
  type TransactionSummary,
} from '../domain/market';
import { findActivePlayer } from '../players/player.record';
import { PrismaService } from '../prisma/prisma.service';
import type { TransactionsQuery } from './market.schemas';
import { toTransactionView, type TransactionView } from './transaction.record';

export interface TransactionHistory {
  readonly transactions: readonly TransactionView[];
  readonly summary: TransactionSummary;
}

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async history(
    clubId: number,
    { type, player_id: playerId }: TransactionsQuery,
  ): Promise<TransactionHistory> {
    await findClub(this.prisma, clubId);
    if (playerId !== undefined) {
      await findActivePlayer(this.prisma, playerId);
    }
    const records = await this.prisma.marketTransaction.findMany({
      where: {
        clubId,
        playerId,
        type: type === undefined ? undefined : { in: type },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    const transactions = records.map(toTransactionView);
    return { transactions, summary: summarizeTransactions(transactions) };
  }
}
