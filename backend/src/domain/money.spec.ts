import {
  centsToAmount,
  divideRounded,
  formatCents,
  parseAmount,
} from './money';

describe('divideRounded (Premissas: meio para longe do zero)', () => {
  it.each([
    [14775, 10, 1478],
    [385, 10, 39],
    [-385, 10, -39],
    [384, 10, 38],
    [-384, 10, -38],
    [7250, 100, 73],
    [7249, 100, 72],
    [878750, 1000, 879],
    [0, 100, 0],
  ])('%i ÷ %i = %i', (numerator, denominator, expected) => {
    expect(divideRounded(numerator, denominator)).toBe(expected);
  });
});

describe('parseAmount', () => {
  it.each([
    ['10', 1000],
    ['10.5', 1050],
    ['10.55', 1055],
    ['0.5', 50],
    ['-38.85', -3885],
    ['0.00', 0],
  ])('lê %s como %i centavos', (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(['', '10,5', '10.555', '1e3', '.5', 'abc'])('recusa %j', (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});

describe('formatCents', () => {
  it.each([
    [4000, '.', '40.00'],
    [30, ',', '0,30'],
    [-3885, ',', '-38,85'],
    [5, '.', '0.05'],
    [0, ',', '0,00'],
  ])('escreve %i com separador %j como %s', (cents, separator, text) => {
    expect(formatCents(cents, separator)).toBe(text);
  });
});

describe('centsToAmount', () => {
  it('devolve o número com duas casas exatas na serialização JSON', () => {
    expect(JSON.stringify([3785, 1, -3885].map(centsToAmount))).toBe(
      '[37.85,0.01,-38.85]',
    );
  });
});
