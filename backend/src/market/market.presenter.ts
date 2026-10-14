import { formatBrasiliaDateTime } from '../domain/datetime';
import type { ContractStatus, TransactionType } from '../domain/market';
import { centsToAmount } from '../domain/money';
import type { PurchaseReceipt, SaleReceipt } from './market.service';
import type { TransactionView } from './transaction.record';

export interface TransactionResponse {
  id: number;
  club_id: number;
  player_id: number;
  player_name: string;
  type: TransactionType;
  value: number;
  fee: number;
  penalty: number;
  profit: number | null;
  cash_change: number;
  created_at: string;
}

export interface PurchaseResponse extends TransactionResponse {
  contract: {
    purchase_value: number;
    loyalty_until: string;
    status: ContractStatus;
  };
  club_cash: number;
}

export interface SaleResponse extends TransactionResponse {
  purchase_value: number;
  remaining_days: number;
  penalty_rate: number;
  contract_status: ContractStatus;
  club_cash: number;
}

export function presentTransaction(
  transaction: TransactionView,
): TransactionResponse {
  return {
    id: transaction.id,
    club_id: transaction.clubId,
    player_id: transaction.playerId,
    player_name: transaction.playerName,
    type: transaction.type,
    value: centsToAmount(transaction.value),
    fee: centsToAmount(transaction.fee),
    penalty: centsToAmount(transaction.penalty),
    profit:
      transaction.profit === null ? null : centsToAmount(transaction.profit),
    cash_change: centsToAmount(transaction.cashChange),
    created_at: formatBrasiliaDateTime(transaction.createdAt),
  };
}

export function presentPurchase(receipt: PurchaseReceipt): PurchaseResponse {
  return {
    ...presentTransaction(receipt.transaction),
    contract: {
      purchase_value: centsToAmount(receipt.contract.purchaseValue),
      loyalty_until: formatBrasiliaDateTime(receipt.contract.loyaltyUntil),
      status: receipt.contract.status,
    },
    club_cash: centsToAmount(receipt.clubCash),
  };
}

export function presentSale(receipt: SaleReceipt): SaleResponse {
  return {
    ...presentTransaction(receipt.transaction),
    purchase_value: centsToAmount(receipt.quote.purchaseValue),
    remaining_days: receipt.quote.remainingDays,
    penalty_rate: receipt.quote.penaltyRate,
    contract_status: receipt.quote.contractStatus,
    club_cash: centsToAmount(receipt.clubCash),
  };
}
