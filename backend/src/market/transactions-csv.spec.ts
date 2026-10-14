import { parseBrasiliaDateTime } from '../domain/datetime';
import type { TransactionView } from './transaction.record';
import { toTransactionsCsv } from './transactions-csv';

const HEADER =
  'data_hora;tipo;jogador;valor;taxa_ou_comissao;multa;lucro;variacao_caixa\n';

const sale: TransactionView = {
  id: 11,
  clubId: 1,
  playerId: 2,
  playerName: 'Meia Lua',
  type: 'VENDA',
  value: 4000,
  fee: 30,
  penalty: 400,
  profit: 300,
  cashChange: 3570,
  createdAt: parseBrasiliaDateTime('2026-11-05T16:40-03:00')!,
};

const purchase: TransactionView = {
  id: 10,
  clubId: 1,
  playerId: 2,
  playerName: 'Meia Lua',
  type: 'COMPRA',
  value: 3700,
  fee: 185,
  penalty: 0,
  profit: null,
  cashChange: -3885,
  createdAt: parseBrasiliaDateTime('2026-11-02T10:15-03:00')!,
};

describe('toTransactionsCsv (RN18)', () => {
  it('reproduz byte a byte o exemplo do Meia Lua no Águias FC', () => {
    expect(toTransactionsCsv([sale, purchase])).toBe(
      HEADER +
        '2026-11-05T16:40:00-03:00;VENDA;Meia Lua;40,00;0,30;4,00;3,00;35,70\n' +
        '2026-11-02T10:15:00-03:00;COMPRA;Meia Lua;37,00;1,85;0,00;;-38,85\n',
    );
  });

  it('traz só o cabeçalho, terminado em LF, sem transações', () => {
    expect(toTransactionsCsv([])).toBe(HEADER);
  });

  it.each([
    ['Zé "Foguete" Lima', '"Zé ""Foguete"" Lima"'],
    ['Ana; Lima', '"Ana; Lima"'],
    ['Zé, o Lima', 'Zé, o Lima'],
  ])('escreve o nome %j como %s', (playerName, cell) => {
    expect(toTransactionsCsv([{ ...sale, playerName }])).toBe(
      `${HEADER}2026-11-05T16:40:00-03:00;VENDA;${cell};40,00;0,30;4,00;3,00;35,70\n`,
    );
  });

  it('escreve prejuízo com sinal de menos', () => {
    const [, row] = toTransactionsCsv([{ ...sale, profit: -750 }]).split('\n');

    expect(row).toBe(
      '2026-11-05T16:40:00-03:00;VENDA;Meia Lua;40,00;0,30;4,00;-7,50;35,70',
    );
  });
});
