import {
  DAY,
  HOUR,
  MINUTE,
  ceilMinute,
  floorMinute,
  loyaltyEndAt,
  parseResponseStamp,
  remainingDays,
  requestStamp,
  responseStamp,
} from './dates';

describe('RN01 formato das datas', () => {
  const instant = Date.UTC(2027, 2, 2, 13, 15, 42);

  it('envia AAAA-MM-DDTHH:MM-03:00 a partir do instante UTC menos 3 horas', () => {
    expect(requestStamp(instant)).toBe('2027-03-02T10:15-03:00');
  });

  it('as respostas trazem os segundos', () => {
    expect(responseStamp(instant)).toBe('2027-03-02T10:15:42-03:00');
  });

  it('lê o formato das respostas de volta ao instante', () => {
    expect(parseResponseStamp('2027-03-02T10:15:42-03:00')).toBe(instant);
    expect(() => parseResponseStamp('2027-03-02T10:15-03:00')).toThrow();
  });

  it('não depende do fuso da máquina na virada do dia', () => {
    expect(requestStamp(Date.UTC(2026, 10, 6, 1, 30))).toBe(
      '2026-11-05T22:30-03:00',
    );
  });

  it('loyaltyEndAt usa o minuto inteiro', () => {
    const end = loyaltyEndAt(instant);
    expect(end.sent).toBe('2027-03-02T10:15-03:00');
    expect(end.expected).toBe('2027-03-02T10:15:00-03:00');
    expect(end.epochMs).toBe(instant - 42_000);
  });
});

describe('RN15 dias restantes arredondados para cima', () => {
  const sale = parseResponseStamp('2026-11-05T16:40:00-03:00');
  const end = parseResponseStamp('2027-03-02T10:15:00-03:00');

  it('116 dias, 17 horas e 35 minutos → 117', () => {
    expect(end - sale).toBe(116 * DAY + 17 * HOUR + 35 * MINUTE);
    expect(remainingDays(end, sale)).toBe(117);
  });

  it.each([
    [10 * DAY + 2 * HOUR, 11],
    [30 * DAY, 30],
    [30 * DAY + MINUTE, 31],
    [180 * DAY, 180],
    [180 * DAY + MINUTE, 181],
    [200 * DAY, 200],
    [0, 0],
    [-MINUTE, 0],
  ])('fim em %i ms → %i dias', (offset, expected) => {
    expect(remainingDays(sale + offset, sale)).toBe(expected);
  });
});

describe('minutos inteiros', () => {
  it('floorMinute e ceilMinute', () => {
    const instant = Date.UTC(2027, 0, 1, 0, 0, 30);
    expect(floorMinute(instant)).toBe(Date.UTC(2027, 0, 1, 0, 0, 0));
    expect(ceilMinute(instant)).toBe(Date.UTC(2027, 0, 1, 0, 1, 0));
    expect(ceilMinute(floorMinute(instant))).toBe(floorMinute(instant));
  });
});
