import {
  characterCount,
  compareAlphabetically,
  compareByNameThenId,
  containsIgnoringAccents,
  countWords,
  hasControlCharacters,
  normalizeSpaces,
} from './text';

describe('normalizeSpaces (V4)', () => {
  it.each([
    ['  Meia   Zeta ', 'Meia Zeta'],
    ['Meia Lua', 'Meia Lua'],
    ['   ', ''],
  ])('normaliza %j para %j', (raw, expected) => {
    expect(normalizeSpaces(raw)).toBe(expected);
  });

  it('só trata o espaço U+0020, sem mexer em outros espaços Unicode', () => {
    expect(normalizeSpaces(' Meia Lua ')).toBe(' Meia Lua ');
  });
});

describe('hasControlCharacters (V4)', () => {
  it.each(['Meia\tLua', 'Meia\nLua', 'Meia\u0000Lua', 'Meia\u0085Lua'])(
    'detecta caractere de controle em %j',
    (text) => {
      expect(hasControlCharacters(text)).toBe(true);
    },
  );

  it('aceita texto sem caractere de controle', () => {
    expect(hasControlCharacters('Zé "Foguete"; Lima')).toBe(false);
  });
});

describe('characterCount', () => {
  it('conta pontos de código, não unidades UTF-16', () => {
    expect(characterCount('a😀b')).toBe(3);
  });
});

describe('countWords', () => {
  it.each([
    ['Meia Lua', 2],
    ['Gama - SC', 2],
    ['Águias Futebol Clube', 3],
    ['Zé', 1],
    ['- .', 0],
  ])('%j tem %i palavras', (text, words) => {
    expect(countWords(text)).toBe(words);
  });
});

describe('containsIgnoringAccents (RN07)', () => {
  it.each([
    ['João Silva', 'joao'],
    ['Meia Lua', 'LUA'],
    ['Conceição', 'CONCEICAO'],
  ])('%j contém %j', (name, search) => {
    expect(containsIgnoringAccents(name, search)).toBe(true);
  });

  it('não encontra texto ausente', () => {
    expect(containsIgnoringAccents('Meia Lua', 'sol')).toBe(false);
  });
});

describe('ordem alfabética (Premissas)', () => {
  it('ordena sem acentos e pela ordem Unicode', () => {
    const names = ['Gama', 'Épsilon', 'Ana-Maria', 'Delta', 'Ana Lima'];

    expect([...names].sort(compareAlphabetically)).toEqual([
      'Ana Lima',
      'Ana-Maria',
      'Delta',
      'Épsilon',
      'Gama',
    ]);
  });

  it('empata nomes iguais sem acento e sem maiúsculas', () => {
    expect(compareAlphabetically('Águias FC', 'aguias fc')).toBe(0);
  });

  it('compara pontos de código acima do plano básico depois dos demais', () => {
    expect(compareAlphabetically('a\u{1d400}', 'a￿')).toBeGreaterThan(0);
  });

  it('desempata nomes iguais pelo id crescente', () => {
    const clubs = [
      { id: 3, name: 'Águias FC' },
      { id: 1, name: 'Aguias FC' },
      { id: 2, name: 'Delta FC' },
    ];

    expect([...clubs].sort(compareByNameThenId).map(({ id }) => id)).toEqual([
      1, 3, 2,
    ]);
  });
});
