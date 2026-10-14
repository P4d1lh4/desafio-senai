import {
  hasRepeatedSortField,
  listPlayers,
  type PlayerListCriteria,
} from './player-listing';
import type { Position, ValuedPlayer } from './player';

function player(
  id: number,
  name: string,
  marketValue: number,
  age = 25,
  position: Position = 'MEI',
): ValuedPlayer {
  return {
    id,
    name,
    position,
    agility: 50,
    age,
    condition: 'APTO',
    baseValue: marketValue,
    marketValue,
    overall: 60,
    attributes: {
      pace: 60,
      shooting: 60,
      passing: 60,
      dribbling: 60,
      defending: 60,
      physical: 60,
    },
    potential: 60,
    clubId: null,
  };
}

const defaults: PlayerListCriteria = { sort: ['name'], page: 1, limit: 10 };

function ids(players: readonly ValuedPlayer[]): number[] {
  return players.map(({ id }) => id);
}

describe('listPlayers: paginação (RN07, tabela do enunciado)', () => {
  const players = Array.from({ length: 23 }, (_, index) =>
    player(index + 1, `Jogador ${String(index + 1).padStart(2, '0')}`, 1000),
  );

  it.each([
    [players, 10, 1, 10, 23, 3, 1],
    [players, 10, 3, 3, 23, 3, 21],
    [players, 10, 4, 0, 23, 3, undefined],
    [players, 50, 1, 23, 23, 1, 1],
    [[], 10, 1, 0, 0, 0, undefined],
  ])(
    'com %#: limit %i, page %i → %i itens, total %i, %i páginas',
    (all, limit, page, items, totalItems, totalPages, firstId) => {
      const result = listPlayers(all, { ...defaults, limit, page });

      expect(result).toMatchObject({ page, limit, totalItems, totalPages });
      expect(result.items).toHaveLength(items);
      expect(result.items[0]?.id).toBe(firstId);
    },
  );
});

describe('listPlayers: busca e filtros de valor (RN07)', () => {
  const players = [
    player(1, 'João Silva', 3000),
    player(2, 'Meia Lua', 3700),
    player(3, 'Lua Nova', 5000),
    player(4, 'Zé Lima', 4000),
  ];

  it('busca no nome sem diferenciar maiúsculas e acentos', () => {
    expect(
      ids(listPlayers(players, { ...defaults, search: 'joao' }).items),
    ).toEqual([1]);
    expect(
      ids(listPlayers(players, { ...defaults, search: 'LUA' }).items),
    ).toEqual([3, 2]);
  });

  it('filtra a faixa de valor de mercado, com os limites inclusivos', () => {
    const result = listPlayers(players, {
      ...defaults,
      minValue: 3700,
      maxValue: 4000,
    });

    expect(ids(result.items)).toEqual([2, 4]);
    expect(result.totalItems).toBe(2);
  });

  it('aceita só um dos limites de valor', () => {
    expect(
      ids(listPlayers(players, { ...defaults, minValue: 4000 }).items),
    ).toEqual([3, 4]);
    expect(
      ids(listPlayers(players, { ...defaults, maxValue: 3000 }).items),
    ).toEqual([1]);
  });
});

describe('listPlayers: ordenação (RN07)', () => {
  const players = [
    player(1, 'Bia Costa', 4000, 30, 'ATA'),
    player(2, 'Ana Lima', 4000, 22, 'GOL'),
    player(3, 'Ana Lima', 2000, 22, 'ZAG'),
    player(4, 'Ćaio Reis', 9000, 35, 'LAT'),
    player(5, 'Davi Melo', 1000, 30, 'MEI'),
  ];

  it.each<[PlayerListCriteria['sort'], number[]]>([
    [['name'], [2, 3, 1, 4, 5]],
    [['value_asc'], [5, 3, 2, 1, 4]],
    [['value_desc'], [4, 2, 1, 3, 5]],
    [['age_asc'], [2, 3, 1, 5, 4]],
    [['age_desc'], [4, 1, 5, 2, 3]],
    [['position'], [2, 3, 4, 5, 1]],
    [
      ['age_asc', 'value_desc'],
      [2, 3, 1, 5, 4],
    ],
    [
      ['age_desc', 'value_asc'],
      [4, 5, 1, 3, 2],
    ],
    [
      ['value_desc', 'age_asc'],
      [4, 2, 1, 3, 5],
    ],
  ])('sort=%j → %j', (sort, expected) => {
    expect(ids(listPlayers(players, { ...defaults, sort }).items)).toEqual(
      expected,
    );
  });
});

describe('hasRepeatedSortField', () => {
  it.each([
    [['value_asc', 'value_desc'], true],
    [['age_asc', 'age_desc'], true],
    [['name', 'name'], true],
    [['value_desc', 'age_asc'], false],
    [['position'], false],
  ] as const)('%j repete o campo: %s', (keys, repeated) => {
    expect(hasRepeatedSortField(keys)).toBe(repeated);
  });
});
