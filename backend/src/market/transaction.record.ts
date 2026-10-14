import type { MarketTransaction } from '@prisma/client';
import { TRANSACTION_TYPES, type TransactionAmounts } from '../domain/market';
import { centsFromDecimal, parseColumn } from '../prisma/columns';

export interface TransactionView extends TransactionAmounts {
  readonly id: number;
  readonly clubId: number;
  readonly playerId: number;
  readonly playerName: string;
  readonly createdAt: Date;
}

export function toTransactionView(record: MarketTransaction): TransactionView {
  return {
    id: record.id,
    clubId: record.clubId,
    playerId: record.playerId,
    playerName: record.playerName,
    type: parseColumn(TRANSACTION_TYPES, record.type),
    value: centsFromDecimal(record.value),
    fee: centsFromDecimal(record.fee),
    penalty: centsFromDecimal(record.penalty),
    profit: record.profit === null ? null : centsFromDecimal(record.profit),
    cashChange: centsFromDecimal(record.cashChange),
    createdAt: record.createdAt,
  };
}
