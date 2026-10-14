import {
  clubFinances,
  isAcronymOfName,
  isValidClubName,
  normalizedClubName,
  sortClubs,
  type ClubSortKey,
} from './club';

describe('isValidClubName (Limites de cada campo)', () => {
  it.each([
    'Águias FC',
    'Gama - SC',
    'São José E.C.',
    'Clube Atlético Mineiro de Belo',
    'Ab C',
  ])('aceita %j', (name) => {
    expect(isValidClubName(name)).toBe(true);
  });

  it.each([
    ['uma palavra', 'Águias'],
    ['seis palavras', 'Um Dois Três Quatro Cinco Seis'],
    ['dígito', 'Clube 10'],
    ['sublinhado', 'Clube_X FC'],
    ['exclamação', 'Clube! FC'],
    ['apóstrofo', "Clube D'Ouro"],
    ['mais de 60 caracteres', `Clube ${'a'.repeat(55)}`],
  ])('recusa nome com %s', (_label, name) => {
    expect(isValidClubName(name)).toBe(false);
  });
});

describe('normalizedClubName (RN10)', () => {
  it('ignora maiúsculas e mantém os acentos', () => {
    expect(normalizedClubName('Águias FC')).toBe(
      normalizedClubName('águias fc'),
    );
    expect(normalizedClubName('Águias FC')).not.toBe(
      normalizedClubName('Aguias FC'),
    );
  });
});

describe('isAcronymOfName (Limites de cada campo)', () => {
  it.each([
    ['AGU', 'Águias FC'],
    ['AFC', 'Águias FC'],
    ['GSC', 'Gama - SC'],
    ['CCF', 'Conceição FC'],
    ['ACE', 'Ação EC'],
    ['DEC', 'Delta FC'],
  ])('aceita %s para %j', (acronym, name) => {
    expect(isAcronymOfName(acronym, name)).toBe(true);
  });

  it.each([
    ['primeira letra diferente', 'GAU', 'Águias FC'],
    ['letras fora de ordem', 'AUG', 'Águias FC'],
    ['letra ausente', 'AGZ', 'Águias FC'],
    ['três letras iguais', 'AAA', 'Aaa Aaa'],
    ['minúsculas', 'agu', 'Águias FC'],
    ['acento', 'ÁGU', 'Águias FC'],
    ['duas letras', 'AG', 'Águias FC'],
    ['quatro letras', 'AGUI', 'Águias FC'],
    ['letra repetida que o nome não repete', 'DLL', 'Delta FC'],
  ])('recusa sigla com %s', (_label, acronym, name) => {
    expect(isAcronymOfName(acronym, name)).toBe(false);
  });
});

describe('clubFinances (RN11)', () => {
  it('soma o elenco e o patrimônio do Águias FC depois da compra', () => {
    expect(clubFinances(26115, [3700])).toEqual({
      cash: 26115,
      squadValue: 3700,
      netWorth: 29815,
    });
  });

  it('zera o elenco de um clube sem jogadores', () => {
    expect(clubFinances(30000, [])).toEqual({
      cash: 30000,
      squadValue: 0,
      netWorth: 30000,
    });
  });
});

describe('sortClubs (RN11)', () => {
  const clubs = [
    { id: 1, name: 'Gama SC', netWorth: 30000 },
    { id: 2, name: 'Águias FC', netWorth: 29815 },
    { id: 3, name: 'Delta FC', netWorth: 30000 },
    { id: 4, name: 'Aguias FC', netWorth: 31000 },
  ];

  it.each<[ClubSortKey, number[]]>([
    ['name', [2, 4, 3, 1]],
    ['net_worth_asc', [2, 3, 1, 4]],
    ['net_worth_desc', [4, 3, 1, 2]],
  ])('sort=%s → %j', (sort, ids) => {
    expect(sortClubs(clubs, sort).map(({ id }) => id)).toEqual(ids);
  });
});
