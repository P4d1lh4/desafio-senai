import {
  DAY_MS,
  formatBrasiliaDateTime,
  parseBrasiliaDateTime,
  remainingDays,
} from './datetime';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

describe('parseBrasiliaDateTime (RN01)', () => {
  it.each([
    ['2027-03-02T10:15-03:00', '2027-03-02T13:15:00.000Z'],
    ['2026-12-31T22:30-03:00', '2027-01-01T01:30:00.000Z'],
    ['2028-02-29T00:00-03:00', '2028-02-29T03:00:00.000Z'],
    ['2027-03-02T23:59-03:00', '2027-03-03T02:59:00.000Z'],
  ])('lê %s como o instante %s', (text, iso) => {
    expect(parseBrasiliaDateTime(text)?.toISOString()).toBe(iso);
  });

  it.each([
    '2027-02-30T10:15-03:00',
    '2027-02-29T10:15-03:00',
    '2027-03-02T24:00-03:00',
    '2027-03-02T10:60-03:00',
    '2027-13-02T10:15-03:00',
    '2027-00-02T10:15-03:00',
    '2027-03-00T10:15-03:00',
    '2027-03-02T10:15',
    '2027-03-02T10:15:00-03:00',
    '2027-03-02T10:15Z',
    '2027-03-02T10:15+00:00',
    '2027-03-02T10:15-0300',
    '2027-03-02 10:15-03:00',
    '2027-3-2T10:15-03:00',
    '2027-03-02t10:15-03:00',
    ' 2027-03-02T10:15-03:00',
    '',
  ])('recusa %j', (text) => {
    expect(parseBrasiliaDateTime(text)).toBeNull();
  });
});

describe('formatBrasiliaDateTime (RN01)', () => {
  it.each([
    ['2026-11-05T19:40:00.000Z', '2026-11-05T16:40:00-03:00'],
    ['2026-11-06T01:30:59.999Z', '2026-11-05T22:30:59-03:00'],
    ['2027-03-02T13:15:00.000Z', '2027-03-02T10:15:00-03:00'],
  ])('escreve %s como %s', (iso, text) => {
    expect(formatBrasiliaDateTime(new Date(iso))).toBe(text);
  });
});

describe('remainingDays (RN15)', () => {
  const now = new Date('2026-11-05T19:40:00.000Z');
  const after = (ms: number): Date => new Date(now.getTime() + ms);

  it.each([
    ['já passou', -DAY_MS, 0],
    ['é o próprio momento', 0, 0],
    ['10 dias e 2 horas', 10 * DAY_MS + 2 * HOUR_MS, 11],
    ['exatamente 30 dias', 30 * DAY_MS, 30],
    ['30 dias e 1 minuto', 30 * DAY_MS + MINUTE_MS, 31],
    ['exatamente 180 dias', 180 * DAY_MS, 180],
    ['180 dias e 1 minuto', 180 * DAY_MS + MINUTE_MS, 181],
    ['200 dias', 200 * DAY_MS, 200],
    ['1 milissegundo', 1, 1],
  ])('fim que %s dá %i dias', (_label, offset, days) => {
    expect(remainingDays(after(offset), now)).toBe(days);
  });

  it('conta 117 dias na venda do Meia Lua (116 dias, 17 horas e 35 minutos)', () => {
    const loyaltyUntil = parseBrasiliaDateTime('2027-03-02T10:15-03:00')!;
    const soldAt = parseBrasiliaDateTime('2026-11-05T16:40-03:00')!;

    expect(remainingDays(loyaltyUntil, soldAt)).toBe(117);
  });

  it('conta 120 dias logo depois da compra do Meia Lua', () => {
    const loyaltyUntil = parseBrasiliaDateTime('2027-03-02T10:15-03:00')!;
    const boughtAt = parseBrasiliaDateTime('2026-11-02T10:15-03:00')!;

    expect(remainingDays(loyaltyUntil, boughtAt)).toBe(120);
  });
});
