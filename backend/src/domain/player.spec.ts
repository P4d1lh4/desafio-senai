import {
  attributeSum,
  calculateBaseValue,
  calculateMarketValue,
  calculateOverall,
  compareSquadOrder,
  isAgilityAllowedForAge,
  isConditionChangeAllowed,
  isPotentialAllowed,
  isValidPlayerName,
  valuePlayer,
  type Attributes,
  type Condition,
  type Position,
} from './player';

function attributes(
  pace: number,
  shooting: number,
  passing: number,
  dribbling: number,
  defending: number,
  physical: number,
): Attributes {
  return { pace, shooting, passing, dribbling, defending, physical };
}

describe('calculateMarketValue (RN02 a RN05, tabela do enunciado)', () => {
  it.each<[number, Condition, number, number, number]>([
    [8200, 'APTO', 20, 25, 8200],
    [8200, 'APTO', 50, 19, 9020],
    [8200, 'MAL_CONDICIONADO', 50, 25, 6970],
    [8200, 'MAL_CONDICIONADO', 80, 21, 8405],
    [8200, 'MAL_CONDICIONADO', 30, 33, 5330],
    [8200, 'DOENTE', 90, 25, 6970],
    [8200, 'DOENTE', 30, 25, 4920],
    [8200, 'DOENTE', 10, 40, 4920],
    [950, 'MAL_CONDICIONADO', 85, 25, 879],
    [100, 'MAL_CONDICIONADO', 50, 35, 100],
  ])(
    'base %i, %s, agilidade %i, %i anos → %i',
    (baseValue, condition, agility, age, marketValue) => {
      expect(calculateMarketValue({ baseValue, condition, agility, age })).toBe(
        marketValue,
      );
    },
  );

  it.each([
    [79, 6970],
    [80, 7585],
    [100, 7585],
    [31, 6970],
    [1, 6150],
  ])(
    'MAL_CONDICIONADO com agilidade %i nas bordas das faixas → %i',
    (agility, marketValue) => {
      expect(
        calculateMarketValue({
          baseValue: 8200,
          condition: 'MAL_CONDICIONADO',
          agility,
          age: 25,
        }),
      ).toBe(marketValue);
    },
  );

  it.each([
    [21, 9020],
    [22, 8200],
    [31, 8200],
    [32, 7380],
  ])('APTO com %i anos nas bordas do ajuste por idade → %i', (age, value) => {
    expect(
      calculateMarketValue({
        baseValue: 8200,
        condition: 'APTO',
        agility: 50,
        age,
      }),
    ).toBe(value);
  });

  it('dá 37,00 ao Meia Lua MAL_CONDICIONADO (base 40,00, agilidade 85, 25 anos)', () => {
    expect(
      calculateMarketValue({
        baseValue: 4000,
        condition: 'MAL_CONDICIONADO',
        agility: 85,
        age: 25,
      }),
    ).toBe(3700);
  });
});

describe('calculateOverall (RN06, tabela do enunciado)', () => {
  it.each<[Position, Attributes, number]>([
    ['MEI', attributes(68, 65, 80, 78, 52, 60), 73],
    ['ATA', attributes(78, 75, 73, 82, 48, 68), 76],
    ['LAT', attributes(72, 70, 78, 76, 70, 66), 72],
    ['ZAG', attributes(50, 90, 60, 40, 80, 75), 73],
    ['GOL', attributes(55, 30, 65, 40, 72, 68), 68],
  ])('%s com %j → %i', (position, values, overall) => {
    expect(calculateOverall(position, values)).toBe(overall);
  });

  it('dá overall 75 ao Meia Lua', () => {
    expect(calculateOverall('MEI', attributes(70, 68, 82, 79, 55, 64))).toBe(
      75,
    );
  });
});

describe('calculateBaseValue (RN06, tabela do enunciado)', () => {
  it.each([
    [75, 86, 25, 4000],
    [60, 70, 30, 1000],
    [61, 70, 30, 1200],
    [76, 80, 22, 4600],
    [85, 92, 27, 10000],
    [70, 84, 21, 3420],
    [70, 84, 22, 3000],
    [45, 90, 18, 363],
    [40, 66, 36, 100],
  ])(
    'overall %i, potencial %i, %i anos → %i',
    (overall, potential, age, baseValue) => {
      expect(calculateBaseValue({ overall, potential, age })).toBe(baseValue);
    },
  );

  it('soma 6,00 por ponto até o overall 99', () => {
    expect(calculateBaseValue({ overall: 99, potential: 99, age: 30 })).toBe(
      18400,
    );
  });
});

describe('valuePlayer', () => {
  it('acrescenta o valor de mercado e o overall ao jogador', () => {
    const player = {
      id: 2,
      name: 'Meia Lua',
      position: 'MEI' as const,
      agility: 85,
      age: 25,
      condition: 'APTO' as const,
      baseValue: 4000,
      attributes: attributes(70, 68, 82, 79, 55, 64),
      potential: 86,
      clubId: null,
    };

    expect(valuePlayer(player)).toEqual({
      ...player,
      marketValue: 4000,
      overall: 75,
    });
  });
});

describe('compareSquadOrder (RN11)', () => {
  it('ordena por posição GOL, ZAG, LAT, MEI, ATA, depois nome e id', () => {
    const squad = [
      { id: 5, name: 'Ugo', position: 'ATA' as const },
      { id: 4, name: 'Bia', position: 'MEI' as const },
      { id: 3, name: 'Ana', position: 'MEI' as const },
      { id: 9, name: 'Ana', position: 'MEI' as const },
      { id: 2, name: 'Zeca', position: 'LAT' as const },
      { id: 1, name: 'Yuri', position: 'ZAG' as const },
      { id: 7, name: 'Zé', position: 'GOL' as const },
    ];

    expect([...squad].sort(compareSquadOrder).map(({ id }) => id)).toEqual([
      7, 1, 2, 3, 9, 4, 5,
    ]);
  });
});

describe('regras do cadastro', () => {
  it.each([
    ['Meia Lua', true],
    ['Zé Lu', true],
    ['Gama - SC', true],
    ['Zé', false],
    ['MeiaLua', false],
    ['Meia Lua 2', false],
    ['Al B', true],
    ['A B', true],
    [`Ana ${'a'.repeat(96)}`, true],
    [`Ana ${'a'.repeat(97)}`, false],
  ])('nome %j válido: %s', (name, valid) => {
    expect(isValidPlayerName(name)).toBe(valid);
  });

  it.each([
    [85, 35, true],
    [86, 35, false],
    [100, 34, true],
  ])('agilidade %i com %i anos: %s', (agility, age, allowed) => {
    expect(isAgilityAllowedForAge(agility, age)).toBe(allowed);
  });

  it('soma os seis atributos', () => {
    expect(attributeSum(attributes(80, 80, 80, 80, 80, 80))).toBe(480);
  });

  it.each([
    [82, 32, true],
    [86, 32, true],
    [81, 32, false],
    [82, 33, true],
    [86, 33, false],
  ])(
    'potencial %i com maior atributo 82 e %i anos: %s',
    (potential, age, allowed) => {
      expect(
        isPotentialAllowed(potential, attributes(70, 68, 82, 79, 55, 64), age),
      ).toBe(allowed);
    },
  );

  it.each<[Condition, Condition, boolean]>([
    ['DOENTE', 'APTO', false],
    ['DOENTE', 'MAL_CONDICIONADO', true],
    ['APTO', 'DOENTE', true],
    ['MAL_CONDICIONADO', 'APTO', true],
  ])('troca de %s para %s permitida: %s', (from, to, allowed) => {
    expect(isConditionChangeAllowed(from, to)).toBe(allowed);
  });
});
