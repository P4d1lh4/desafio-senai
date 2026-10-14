import { attributesForOverall, MEIA_LUA } from './factories';
import {
  baseValue,
  commission,
  compareNames,
  divideRoundingHalfAway,
  marketValue,
  money,
  overall,
  penalty,
  penaltyRate,
  purchaseFee,
  sale,
  type Condition,
  type Position,
} from './money';

describe('arredondamento (Premissas)', () => {
  it.each([
    [14775, 10, 1478],
    [385, 10, 39],
    [1002, 10, 100],
    [-7500, 10, -750],
    [-385, 10, -39],
  ])(
    '%i / %i → %i, meio para longe do zero',
    (numerator, denominator, expected) => {
      expect(divideRoundingHalfAway(numerator, denominator)).toBe(expected);
    },
  );
});

describe('RN06 overall pelos pesos da posição', () => {
  it.each<[Position, number[], number]>([
    ['MEI', [68, 65, 80, 78, 52, 60], 73],
    ['ATA', [78, 75, 73, 82, 48, 68], 76],
    ['LAT', [72, 70, 78, 76, 70, 66], 72],
    ['ZAG', [50, 90, 60, 40, 80, 75], 73],
    ['GOL', [55, 30, 65, 40, 72, 68], 68],
  ])('%s %j → overall %i', (position, values, expected) => {
    const [pace, shooting, passing, dribbling, defending, physical] = values;
    expect(
      overall(position, {
        pace,
        shooting,
        passing,
        dribbling,
        defending,
        physical,
      }),
    ).toBe(expected);
  });

  it('o jogador Meia Lua do enunciado tem overall 75', () => {
    const { pace, shooting, passing, dribbling, defending, physical } =
      MEIA_LUA;
    expect(
      overall('MEI', {
        pace,
        shooting,
        passing,
        dribbling,
        defending,
        physical,
      }),
    ).toBe(75);
  });

  it.each<[Position, number]>([
    ['GOL', 99],
    ['ZAG', 82],
    ['ATA', 95],
    ['MEI', 80],
    ['LAT', 80],
  ])(
    'attributesForOverall(%s, %i) reproduz o overall pedido',
    (position, target) => {
      const attributes = attributesForOverall(position, target);
      expect(overall(position, attributes)).toBe(target);
      expect(Math.max(...Object.values(attributes))).toBe(target);
      expect(
        Object.values(attributes).reduce((a, b) => a + b, 0),
      ).toBeLessThanOrEqual(480);
    },
  );
});

describe('RN06 valor base', () => {
  it.each([
    [75, 86, 25, 40],
    [60, 70, 30, 10],
    [61, 70, 30, 12],
    [76, 80, 22, 46],
    [85, 92, 27, 100],
    [70, 84, 21, 34.2],
    [70, 84, 22, 30],
    [45, 90, 18, 3.63],
    [40, 66, 36, 1],
  ])(
    'overall %i, potencial %i, idade %i → %s',
    (o, potential, age, expected) => {
      expect(money(baseValue(o, potential, age))).toBe(expected);
    },
  );
});

describe('RN02 a RN05 valor de mercado', () => {
  it.each<[number, Condition, number, number, number]>([
    [82, 'APTO', 20, 25, 82],
    [82, 'APTO', 50, 19, 90.2],
    [82, 'MAL_CONDICIONADO', 50, 25, 69.7],
    [82, 'MAL_CONDICIONADO', 80, 21, 84.05],
    [82, 'MAL_CONDICIONADO', 30, 33, 53.3],
    [82, 'DOENTE', 90, 25, 69.7],
    [82, 'DOENTE', 30, 25, 49.2],
    [82, 'DOENTE', 10, 40, 49.2],
    [9.5, 'MAL_CONDICIONADO', 85, 25, 8.79],
    [1, 'MAL_CONDICIONADO', 50, 35, 1],
    [40, 'MAL_CONDICIONADO', 85, 25, 37],
    [114, 'APTO', 60, 20, 125.4],
    [46, 'DOENTE', 20, 34, 27.6],
    [1.5, 'DOENTE', 50, 36, 1],
    [9.5, 'MAL_CONDICIONADO', 25, 22, 7.13],
  ])(
    'base %s, %s, agilidade %i, idade %i → %s',
    (base, condition, agility, age, expected) => {
      expect(money(marketValue(base * 100, condition, agility, age))).toBe(
        expected,
      );
    },
  );
});

describe('RN13 taxa de compra', () => {
  it.each([
    [28, 0],
    [30, 0],
    [30.01, 1.5],
    [47.62, 2.38],
    [48, 2.4],
    [37, 1.85],
  ])('valor %s → taxa %s', (value, expected) => {
    expect(money(purchaseFee(value * 100))).toBe(expected);
  });
});

describe('RN15 multa por fidelidade', () => {
  it.each([
    [0, 0],
    [11, 5],
    [30, 5],
    [31, 10],
    [180, 10],
    [181, 20],
    [200, 20],
  ])('%i dias restantes → %i%%', (days, expected) => {
    expect(penaltyRate(days)).toBe(expected);
  });

  it('limita a multa a 10,00', () => {
    expect(money(penalty(7600, 200))).toBe(10);
    expect(money(penalty(4000, 117))).toBe(4);
  });
});

describe('RN16 comissão progressiva', () => {
  it.each([
    [3, 0.3],
    [3.85, 0.39],
    [10, 1],
    [10.01, 1],
    [15, 2],
    [-7.5, 0],
    [0, 0],
  ])('lucro %s → comissão %s', (profit, expected) => {
    expect(money(commission(profit * 100))).toBe(expected);
  });
});

describe('RN16 venda completa', () => {
  it('reproduz a venda do Meia Lua do enunciado', () => {
    expect(sale(4000, 3700, 117)).toEqual({
      value: 40,
      purchaseValue: 37,
      remainingDays: 117,
      penaltyRate: 10,
      penalty: 4,
      profit: 3,
      fee: 0.3,
      cashChange: 35.7,
      contractStatus: 'RESCINDIDO',
    });
  });

  it.each([
    [60, 75, 200, 10, 2, 63],
    [25, 25, 0, 0, 0, 25],
    [37, 40, 117, 4, 0.3, 35.7],
  ])(
    'compra %s, venda %s, %i dias → multa %s, comissão %s, crédito %s',
    (purchase, value, days, expectedPenalty, expectedFee, credit) => {
      const result = sale(value * 100, purchase * 100, days);
      expect(result.penalty).toBe(expectedPenalty);
      expect(result.fee).toBe(expectedFee);
      expect(result.cashChange).toBe(credit);
    },
  );
});

describe('ordem alfabética (Premissas)', () => {
  it('ignora acentos e maiúsculas e põe o espaço antes do hífen', () => {
    const names = [
      'Gama SC',
      'Ana-Maria',
      'Épsilon EC',
      'Delta FC',
      'Ana Lima',
    ];
    expect([...names].sort(compareNames)).toEqual([
      'Ana Lima',
      'Ana-Maria',
      'Delta FC',
      'Épsilon EC',
      'Gama SC',
    ]);
  });

  it('trata "Águias FC" e "Aguias FC" como empate', () => {
    expect(compareNames('Águias FC', 'Aguias FC')).toBe(0);
  });
});
