import { BadRequestException } from '@nestjs/common';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import { purchaseSchema, transactionsQuerySchema } from './market.schemas';

const pipe = new ZodValidationPipe(purchaseSchema);

describe('transactionsQuerySchema (RN17 e RN18)', () => {
  const queryPipe = new ZodValidationPipe(transactionsQuerySchema);

  it.each([
    [{}, {}],
    [{ type: 'VENDA' }, { type: ['VENDA'] }],
    [
      { type: 'COMPRA,VENDA', player_id: '2' },
      { type: ['COMPRA', 'VENDA'], player_id: 2 },
    ],
  ])('lê %j', (query, expected) => {
    expect(queryPipe.transform(query)).toEqual(expected);
  });

  it.each([
    { type: '' },
    { type: 'venda' },
    { type: 'COMPRA,venda' },
    { type: 'VENDA,VENDA' },
    { type: 'COMPRA, VENDA' },
    { player_id: '0' },
    { player_id: '' },
    { player_id: 'abc' },
  ])('recusa %j com 400', (query) => {
    expect(() => queryPipe.transform(query)).toThrow(BadRequestException);
  });
});

describe('purchaseSchema (Limites de cada campo e RN01)', () => {
  it('lê o clube e o fim da fidelidade e ignora valores em moedas', () => {
    expect(
      pipe.transform({
        club_id: 1,
        loyalty_until: '2027-03-02T10:15-03:00',
        value: 1,
      }),
    ).toEqual({
      club_id: 1,
      loyalty_until: new Date('2027-03-02T13:15:00.000Z'),
    });
  });

  it.each([
    { loyalty_until: '2027-03-02T10:15-03:00' },
    { club_id: 0, loyalty_until: '2027-03-02T10:15-03:00' },
    { club_id: -1, loyalty_until: '2027-03-02T10:15-03:00' },
    { club_id: '1', loyalty_until: '2027-03-02T10:15-03:00' },
    { club_id: 1 },
    { club_id: 1, loyalty_until: null },
    { club_id: 1, loyalty_until: '2027-03-02T10:15' },
    { club_id: 1, loyalty_until: '2027-03-02T10:15:00-03:00' },
    { club_id: 1, loyalty_until: '2027-02-30T10:15-03:00' },
    { club_id: 1, loyaltyUntil: '2027-03-02T10:15-03:00' },
  ])('recusa %j com 400', (body) => {
    expect(() => pipe.transform(body)).toThrow(BadRequestException);
  });
});
