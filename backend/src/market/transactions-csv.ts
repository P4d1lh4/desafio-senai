import { formatBrasiliaDateTime } from '../domain/datetime';
import { formatCents, type Cents } from '../domain/money';
import type { TransactionView } from './transaction.record';

export const CSV_CONTENT_TYPE = 'text/csv; charset=utf-8';

const SEPARATOR = ';';
const DECIMAL_SEPARATOR = ',';
const HEADER = [
  'data_hora',
  'tipo',
  'jogador',
  'valor',
  'taxa_ou_comissao',
  'multa',
  'lucro',
  'variacao_caixa',
];
const NEEDS_QUOTES = /[;"]/;

function csvText(text: string): string {
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function csvMoney(cents: Cents | null): string {
  return cents === null ? '' : formatCents(cents, DECIMAL_SEPARATOR);
}

function csvRow(transaction: TransactionView): string[] {
  return [
    formatBrasiliaDateTime(transaction.createdAt),
    transaction.type,
    csvText(transaction.playerName),
    csvMoney(transaction.value),
    csvMoney(transaction.fee),
    csvMoney(transaction.penalty),
    csvMoney(transaction.profit),
    csvMoney(transaction.cashChange),
  ];
}

export function toTransactionsCsv(
  transactions: readonly TransactionView[],
): string {
  return [HEADER, ...transactions.map(csvRow)]
    .map((cells) => `${cells.join(SEPARATOR)}\n`)
    .join('');
}
