import { z } from 'zod';
import { TRANSACTION_TYPES } from '../domain/market';
import { bodyId, brasiliaDateTime, queryId, queryList } from '../http/schemas';

export const purchaseSchema = z.object({
  club_id: bodyId(),
  loyalty_until: brasiliaDateTime(),
});
export type Purchase = z.output<typeof purchaseSchema>;

export const transactionsQuerySchema = z.object({
  type: queryList(TRANSACTION_TYPES).optional(),
  player_id: queryId().optional(),
});
export type TransactionsQuery = z.output<typeof transactionsQuerySchema>;
