import {
  fitsFormation,
  formTeam,
  isLineupComplete,
  matchAttributeValue,
  matchResult,
  playMatch,
  type Formation,
  type Starter,
} from './match';
import type { Attributes, Condition, Position } from './player';

function starter(
  id: number,
  name: string,
  position: Position,
  attributes: Partial<Attributes>,
  condition: Condition = 'APTO',
): Starter {
  return {
    id,
    name,
    position,
    condition,
    attributes: {
      pace: 50,
      shooting: 50,
      passing: 50,
      dribbling: 50,
      defending: 50,
      physical: 50,
      ...attributes,
    },
  };
}

const aguias = [
  starter(34, 'Otto Rangel', 'ATA', { shooting: 75 }),
  starter(
    31,
    'Davi Lins',
    'LAT',
    { dribbling: 74, defending: 66 },
    'MAL_CONDICIONADO',
  ),
  starter(30, 'Rui Prado', 'GOL', { defending: 77 }),
  starter(33, 'Lauro Neves', 'MEI', { passing: 82 }),
  starter(32, 'Téo Brandão', 'ZAG', { defending: 84 }),
];

const delta = [
  starter(40, 'Ivo Teles', 'GOL', { defending: 72 }),
  starter(41, 'Hugo Vaz', 'ZAG', { defending: 84 }),
  starter(42, 'Lino Matos', 'LAT', { dribbling: 79, defending: 63 }),
  starter(43, 'Nei Soares', 'MEI', { passing: 70 }),
  starter(44, 'Ugo Falcão', 'ATA', { shooting: 81 }),
];

describe('fitsFormation (RN19)', () => {
  it.each<[Formation, Position[]]>([
    ['3-1', ['GOL', 'ZAG', 'LAT', 'LAT', 'ATA']],
    ['2-2', ['GOL', 'ZAG', 'LAT', 'ATA', 'ATA']],
    ['2-1-1', ['GOL', 'ZAG', 'LAT', 'MEI', 'ATA']],
    ['1-2-1', ['GOL', 'ZAG', 'MEI', 'MEI', 'ATA']],
    ['3-1', ['ATA', 'ZAG', 'ZAG', 'GOL', 'ZAG']],
  ])('aceita %s com %j', (formation, positions) => {
    expect(fitsFormation(positions, formation)).toBe(true);
  });

  it.each<[Formation, Position[]]>([
    ['2-1-1', ['GOL', 'ZAG', 'LAT', 'ATA', 'ATA']],
    ['2-1-1', ['GOL', 'GOL', 'LAT', 'MEI', 'ATA']],
    ['2-1-1', ['ZAG', 'ZAG', 'LAT', 'MEI', 'ATA']],
    ['1-2-1', ['GOL', 'ZAG', 'MEI', 'ATA', 'ATA']],
    ['3-1', ['GOL', 'ZAG', 'LAT', 'LAT']],
  ])('recusa %s com %j', (formation, positions) => {
    expect(fitsFormation(positions, formation)).toBe(false);
  });
});

describe('isLineupComplete (RN19)', () => {
  it.each([
    [5, true],
    [4, false],
    [0, false],
  ])('%i titulares formam escalação completa: %s', (count, complete) => {
    expect(isLineupComplete(count)).toBe(complete);
  });
});

describe('matchAttributeValue (RN20, passo 3)', () => {
  it.each<[Condition, number, number]>([
    ['MAL_CONDICIONADO', 74, 63],
    ['MAL_CONDICIONADO', 50, 43],
    ['MAL_CONDICIONADO', 66, 56],
    ['APTO', 74, 74],
  ])('%s com %i joga com %i', (condition, value, expected) => {
    const team = formTeam(1, [
      starter(1, 'Ana Gol', 'GOL', { defending: value }, condition),
      starter(2, 'Bia Zag', 'ZAG', {}),
      starter(3, 'Cris Lat', 'LAT', {}),
      starter(4, 'Duda Mei', 'MEI', {}),
      starter(5, 'Edu Ata', 'ATA', {}),
    ]);

    expect(matchAttributeValue(team.goalkeeper, 'defending')).toBe(expected);
  });
});

describe('formTeam', () => {
  it('numera os jogadores de linha pela ordem do elenco', () => {
    const team = formTeam(1, aguias);

    expect(team.goalkeeper.id).toBe(30);
    expect(team.linePlayers.map(({ id }) => id)).toEqual([32, 31, 33, 34]);
  });

  it('ordena dois MEI pelo nome no 1-2-1', () => {
    const team = formTeam(1, [
      starter(5, 'Zico Meia', 'MEI', {}),
      starter(1, 'Gol Leiro', 'GOL', {}),
      starter(6, 'Ana Meia', 'MEI', {}),
      starter(2, 'Zag Ueiro', 'ZAG', {}),
      starter(3, 'Ata Cante', 'ATA', {}),
    ]);

    expect(team.linePlayers.map(({ id }) => id)).toEqual([2, 6, 5, 3]);
  });

  it.each([
    [
      'sem goleiro',
      aguias.map((player) => ({ ...player, position: 'ZAG' as const })),
    ],
    ['com 4 titulares', aguias.slice(0, 4)],
    [
      'com titular DOENTE',
      aguias.map((player) => ({ ...player, condition: 'DOENTE' as const })),
    ],
  ])('recusa time %s', (_label, starters) => {
    expect(() => formTeam(1, starters)).toThrow('não forma um time');
  });
});

describe('playMatch (RN20, exemplo do enunciado)', () => {
  const outcome = playMatch(formTeam(1, aguias), formTeam(2, delta));

  it('termina Águias FC 1 × 2 Delta FC, com vitória do visitante', () => {
    expect(outcome).toMatchObject({
      homeGoals: 1,
      awayGoals: 2,
      result: 'VISITANTE',
    });
  });

  it('disputa os 6 duelos na ordem e com os valores da tabela', () => {
    expect(
      outcome.duels.map((duel) => [
        duel.order,
        duel.attackingClubId,
        duel.attacker.playerId,
        duel.attacker.attribute,
        duel.attacker.value,
        duel.defender.playerId,
        duel.defender.attribute,
        duel.defender.value,
        duel.goal,
      ]),
    ).toEqual([
      [1, 1, 34, 'shooting', 75, 40, 'defending', 72, true],
      [2, 1, 33, 'passing', 82, 41, 'defending', 84, false],
      [3, 1, 31, 'dribbling', 63, 42, 'defending', 63, false],
      [4, 2, 44, 'shooting', 81, 30, 'defending', 77, true],
      [5, 2, 43, 'passing', 70, 32, 'defending', 84, false],
      [6, 2, 42, 'dribbling', 79, 31, 'defending', 56, true],
    ]);
  });

  it('grava nome, posição e condição do momento em cada lado do duelo', () => {
    expect(outcome.duels[2].attacker).toEqual({
      playerId: 31,
      playerName: 'Davi Lins',
      position: 'LAT',
      condition: 'MAL_CONDICIONADO',
      attribute: 'dribbling',
      value: 63,
    });
  });
});

describe('matchResult (RN20, passo 6)', () => {
  it.each([
    [2, 1, 'MANDANTE'],
    [1, 1, 'EMPATE'],
    [0, 3, 'VISITANTE'],
  ])('%i × %i → %s', (home, away, result) => {
    expect(matchResult(home, away)).toBe(result);
  });
});
