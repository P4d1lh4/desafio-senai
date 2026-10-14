import { pickBand, type Band } from './bands';
import { DAY_MS, remainingDays } from './datetime';
import { divideRounded, type Cents } from './money';

export const TRANSACTION_TYPES = ['COMPRA', 'VENDA'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const CONTRACT_STATUSES = ['ATIVO', 'ENCERRADO', 'RESCINDIDO'] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const MARKET_LIMITS = {
  maxSquadSize: 12,
  maxLoyaltyDays: 1095,
} as const;

const PERCENT = 100;
const PURCHASE_FEE_PERCENT = 5;
const PURCHASE_FEE_FREE_UP_TO: Cents = 3000;
const CASH_LIMIT_DIVISOR = 2;
const PENALTY_CAP: Cents = 1000;

const PENALTY_RATE_BY_REMAINING_DAYS: readonly Band<number>[] = [
  { upTo: 0, value: 0 },
  { upTo: 30, value: 5 },
  { upTo: 180, value: 10 },
  { upTo: Infinity, value: 20 },
];

const COMMISSION_TIERS = [
  { above: 0, upTo: 1000, percent: 10 },
  { above: 1000, upTo: Infinity, percent: 20 },
] as const;

export function isLoyaltyWithinWindow(loyaltyUntil: Date, now: Date): boolean {
  const ahead = loyaltyUntil.getTime() - now.getTime();
  return ahead > 0 && ahead <= MARKET_LIMITS.maxLoyaltyDays * DAY_MS;
}

export interface PurchaseQuote {
  readonly value: Cents;
  readonly fee: Cents;
  readonly cost: Cents;
  readonly withinCashLimit: boolean;
}

export function quotePurchase(marketValue: Cents, cash: Cents): PurchaseQuote {
  const fee =
    marketValue > PURCHASE_FEE_FREE_UP_TO
      ? divideRounded(marketValue * PURCHASE_FEE_PERCENT, PERCENT)
      : 0;
  const cost = marketValue + fee;
  return {
    value: marketValue,
    fee,
    cost,
    withinCashLimit: cost * CASH_LIMIT_DIVISOR <= cash,
  };
}

export interface ContractTerms {
  readonly remainingDays: number;
  readonly penaltyRate: number;
}

export function contractTerms(loyaltyUntil: Date, now: Date): ContractTerms {
  const days = remainingDays(loyaltyUntil, now);
  return {
    remainingDays: days,
    penaltyRate: pickBand(PENALTY_RATE_BY_REMAINING_DAYS, days),
  };
}

export function calculatePenalty(
  marketValue: Cents,
  penaltyRate: number,
): Cents {
  return Math.min(
    divideRounded(marketValue * penaltyRate, PERCENT),
    PENALTY_CAP,
  );
}

export function calculateCommission(profit: Cents): Cents {
  if (profit <= 0) {
    return 0;
  }
  const weighted = COMMISSION_TIERS.reduce(
    (sum, tier) =>
      sum +
      Math.max(0, Math.min(profit, tier.upTo) - tier.above) * tier.percent,
    0,
  );
  return divideRounded(weighted, PERCENT);
}

export interface SaleInput {
  readonly marketValue: Cents;
  readonly purchaseValue: Cents;
  readonly loyaltyUntil: Date;
  readonly now: Date;
}

export interface SaleQuote extends ContractTerms {
  readonly value: Cents;
  readonly purchaseValue: Cents;
  readonly penalty: Cents;
  readonly profit: Cents;
  readonly commission: Cents;
  readonly credit: Cents;
  readonly contractStatus: ContractStatus;
}

export function quoteSale({
  marketValue,
  purchaseValue,
  loyaltyUntil,
  now,
}: SaleInput): SaleQuote {
  const terms = contractTerms(loyaltyUntil, now);
  const penalty = calculatePenalty(marketValue, terms.penaltyRate);
  const profit = marketValue - purchaseValue;
  const commission = calculateCommission(profit);
  return {
    ...terms,
    value: marketValue,
    purchaseValue,
    penalty,
    profit,
    commission,
    credit: marketValue - penalty - commission,
    contractStatus: penalty > 0 ? 'RESCINDIDO' : 'ENCERRADO',
  };
}

export interface TransactionAmounts {
  readonly type: TransactionType;
  readonly value: Cents;
  readonly fee: Cents;
  readonly penalty: Cents;
  readonly profit: Cents | null;
  readonly cashChange: Cents;
}

export interface TransactionSummary {
  readonly totalSpent: Cents;
  readonly totalReceived: Cents;
  readonly totalFees: Cents;
  readonly totalPenalties: Cents;
  readonly totalProfit: Cents;
}

const EMPTY_SUMMARY: TransactionSummary = {
  totalSpent: 0,
  totalReceived: 0,
  totalFees: 0,
  totalPenalties: 0,
  totalProfit: 0,
};

function addToSummary(
  summary: TransactionSummary,
  transaction: TransactionAmounts,
): TransactionSummary {
  const totalFees = summary.totalFees + transaction.fee;
  if (transaction.type === 'COMPRA') {
    return {
      ...summary,
      totalFees,
      totalSpent: summary.totalSpent + transaction.value + transaction.fee,
    };
  }
  return {
    ...summary,
    totalFees,
    totalReceived: summary.totalReceived + transaction.cashChange,
    totalPenalties: summary.totalPenalties + transaction.penalty,
    totalProfit: summary.totalProfit + (transaction.profit ?? 0),
  };
}

export function summarizeTransactions(
  transactions: readonly TransactionAmounts[],
): TransactionSummary {
  return transactions.reduce(addToSummary, EMPTY_SUMMARY);
}
