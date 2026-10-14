import { DAY_MS, parseBrasiliaDateTime } from './datetime';
import {
  calculateCommission,
  calculatePenalty,
  contractTerms,
  isLoyaltyWithinWindow,
  quotePurchase,
  quoteSale,
  summarizeTransactions,
  type TransactionAmounts,
} from './market';

const NOW = new Date('2026-11-05T19:40:00.000Z');
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

function afterNow(ms: number): Date {
  return new Date(NOW.getTime() + ms);
}

describe('quotePurchase (RN13, tabela do enunciado)', () => {
  it.each([
    [30000, 2800, 0, 2800, true],
    [30000, 3000, 0, 3000, true],
    [30000, 3001, 150, 3151, true],
    [10000, 4762, 238, 5000, true],
    [10000, 4800, 240, 5040, false],
  ])(
    'caixa %i, valor %i → taxa %i, custo %i, dentro do limite: %s',
    (cash, value, fee, cost, withinCashLimit) => {
      expect(quotePurchase(value, cash)).toEqual({
        value,
        fee,
        cost,
        withinCashLimit,
      });
    },
  );

  it('recusa custo de 130,58 com caixa de 261,15, sem arredondar o limite', () => {
    expect(quotePurchase(12437, 26115)).toMatchObject({
      cost: 13059,
      withinCashLimit: false,
    });
    expect(quotePurchase(12436, 26115)).toMatchObject({
      cost: 13058,
      withinCashLimit: false,
    });
    expect(quotePurchase(12435, 26115)).toMatchObject({
      cost: 13057,
      withinCashLimit: true,
    });
  });

  it('cobra 1,85 de taxa na compra do Meia Lua por 37,00', () => {
    expect(quotePurchase(3700, 30000)).toEqual({
      value: 3700,
      fee: 185,
      cost: 3885,
      withinCashLimit: true,
    });
  });
});

describe('isLoyaltyWithinWindow (Limites de cada campo)', () => {
  it.each([
    ['o próprio momento', 0, false],
    ['o passado', -MINUTE_MS, false],
    ['1 minuto depois', MINUTE_MS, true],
    ['exatamente 1.095 dias depois', 1095 * DAY_MS, true],
    ['1.095 dias e 1 milissegundo depois', 1095 * DAY_MS + 1, false],
  ])('aceita %s: %s', (_label, offset, accepted) => {
    expect(isLoyaltyWithinWindow(afterNow(offset), NOW)).toBe(accepted);
  });
});

describe('contractTerms (RN15, tabela do enunciado)', () => {
  it.each([
    ['já passou', -DAY_MS, 0, 0],
    ['10 dias e 2 horas', 10 * DAY_MS + 2 * HOUR_MS, 11, 5],
    ['exatamente 30 dias', 30 * DAY_MS, 30, 5],
    ['30 dias e 1 minuto', 30 * DAY_MS + MINUTE_MS, 31, 10],
    ['exatamente 180 dias', 180 * DAY_MS, 180, 10],
    ['180 dias e 1 minuto', 180 * DAY_MS + MINUTE_MS, 181, 20],
    ['200 dias', 200 * DAY_MS, 200, 20],
  ])(
    'fim que %s → %i dias e multa de %i%%',
    (_label, offset, remainingDays, penaltyRate) => {
      expect(contractTerms(afterNow(offset), NOW)).toEqual({
        remainingDays,
        penaltyRate,
      });
    },
  );
});

describe('calculatePenalty (RN15)', () => {
  it.each([
    [4000, 10, 400],
    [7500, 20, 1000],
    [5000, 20, 1000],
    [5005, 20, 1000],
    [3000, 5, 150],
    [2500, 0, 0],
    [4975, 20, 995],
  ])('valor %i com %i%% → %i', (value, rate, penalty) => {
    expect(calculatePenalty(value, rate)).toBe(penalty);
  });
});

describe('calculateCommission (RN16, tabela do enunciado)', () => {
  it.each([
    [300, 30],
    [385, 39],
    [1000, 100],
    [1001, 100],
    [1500, 200],
    [-750, 0],
    [0, 0],
  ])('lucro %i → comissão %i', (profit, commission) => {
    expect(calculateCommission(profit)).toBe(commission);
  });
});

describe('quoteSale (RN15 e RN16, tabela do enunciado)', () => {
  it.each([
    [3700, 4000, 117 * DAY_MS, 400, 300, 30, 3570, 'RESCINDIDO'],
    [5000, 4250, 200 * DAY_MS, 850, -750, 0, 3400, 'RESCINDIDO'],
    [2615, 3000, 11 * DAY_MS, 150, 385, 39, 2811, 'RESCINDIDO'],
    [2500, 2500, -DAY_MS, 0, 0, 0, 2500, 'ENCERRADO'],
    [6000, 7500, 200 * DAY_MS, 1000, 1500, 200, 6300, 'RESCINDIDO'],
  ])(
    'compra %i, venda %i → multa %i, lucro %i, comissão %i, crédito %i, %s',
    (
      purchaseValue,
      marketValue,
      offset,
      penalty,
      profit,
      commission,
      credit,
      contractStatus,
    ) => {
      expect(
        quoteSale({
          marketValue,
          purchaseValue,
          loyaltyUntil: afterNow(offset),
          now: NOW,
        }),
      ).toMatchObject({
        value: marketValue,
        purchaseValue,
        penalty,
        profit,
        commission,
        credit,
        contractStatus,
      });
    },
  );

  it('reproduz a venda do Meia Lua em 05/11/2026 às 16h40', () => {
    expect(
      quoteSale({
        marketValue: 4000,
        purchaseValue: 3700,
        loyaltyUntil: parseBrasiliaDateTime('2027-03-02T10:15-03:00')!,
        now: parseBrasiliaDateTime('2026-11-05T16:40-03:00')!,
      }),
    ).toEqual({
      value: 4000,
      purchaseValue: 3700,
      remainingDays: 117,
      penaltyRate: 10,
      penalty: 400,
      profit: 300,
      commission: 30,
      credit: 3570,
      contractStatus: 'RESCINDIDO',
    });
  });
});

describe('summarizeTransactions (RN17)', () => {
  const purchase: TransactionAmounts = {
    type: 'COMPRA',
    value: 3700,
    fee: 185,
    penalty: 0,
    profit: null,
    cashChange: -3885,
  };
  const sale: TransactionAmounts = {
    type: 'VENDA',
    value: 4000,
    fee: 30,
    penalty: 400,
    profit: 300,
    cashChange: 3570,
  };

  it('soma compra e venda do Meia Lua como no exemplo sem filtro', () => {
    expect(summarizeTransactions([sale, purchase])).toEqual({
      totalSpent: 3885,
      totalReceived: 3570,
      totalFees: 215,
      totalPenalties: 400,
      totalProfit: 300,
    });
  });

  it('soma só a venda com type=VENDA', () => {
    expect(summarizeTransactions([sale])).toEqual({
      totalSpent: 0,
      totalReceived: 3570,
      totalFees: 30,
      totalPenalties: 400,
      totalProfit: 300,
    });
  });

  it('zera todos os totais sem transações', () => {
    expect(summarizeTransactions([])).toEqual({
      totalSpent: 0,
      totalReceived: 0,
      totalFees: 0,
      totalPenalties: 0,
      totalProfit: 0,
    });
  });

  it('soma prejuízo com sinal', () => {
    expect(
      summarizeTransactions([sale, { ...sale, profit: -750 }]).totalProfit,
    ).toBe(-450);
  });
});
