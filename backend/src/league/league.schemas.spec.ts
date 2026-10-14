import { BadRequestException } from '@nestjs/common';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  lineupSchema,
  matchesQuerySchema,
  matchSchema,
} from './league.schemas';

const lineupPipe = new ZodValidationPipe(lineupSchema);

describe('matchSchema (RN20, conferências)', () => {
  const matchPipe = new ZodValidationPipe(matchSchema);

  it('lê mandante e visitante', () => {
    expect(matchPipe.transform({ home_club_id: 1, away_club_id: 2 })).toEqual({
      home_club_id: 1,
      away_club_id: 2,
    });
  });

  it.each([
    { home_club_id: 1, away_club_id: 1 },
    { home_club_id: 1 },
    { home_club_id: 0, away_club_id: 2 },
    { home_club_id: 1, away_club_id: -2 },
    { home_club_id: '1', away_club_id: 2 },
    { home_club_id: 1, away_club_id: null },
  ])('recusa %j com 400', (body) => {
    expect(() => matchPipe.transform(body)).toThrow(BadRequestException);
  });
});

describe('matchesQuerySchema (RN21)', () => {
  const queryPipe = new ZodValidationPipe(matchesQuerySchema);

  it('lê o filtro de clube', () => {
    expect(queryPipe.transform({ club_id: '3' })).toEqual({ club_id: 3 });
  });

  it.each(['', '0', '01', 'abc'])('recusa club_id=%j com 400', (clubId) => {
    expect(() => queryPipe.transform({ club_id: clubId })).toThrow(
      BadRequestException,
    );
  });
});

describe('lineupSchema (RN19)', () => {
  it('aceita a formação e os 5 ids em qualquer ordem', () => {
    expect(
      lineupPipe.transform({
        formation: '2-1-1',
        player_ids: [34, 31, 30, 33, 32],
        club_id: 9,
      }),
    ).toEqual({ formation: '2-1-1', player_ids: [34, 31, 30, 33, 32] });
  });

  it.each([
    { player_ids: [1, 2, 3, 4, 5] },
    { formation: '4-0', player_ids: [1, 2, 3, 4, 5] },
    { formation: '2-1-1 ', player_ids: [1, 2, 3, 4, 5] },
    { formation: '2-1-1' },
    { formation: '2-1-1', player_ids: '1,2,3,4,5' },
    { formation: '2-1-1', player_ids: [1, 2, 3, 4] },
    { formation: '2-1-1', player_ids: [1, 2, 3, 4, 5, 6] },
    { formation: '2-1-1', player_ids: [1, 2, 3, 4, 4] },
    { formation: '2-1-1', player_ids: [0, 2, 3, 4, 5] },
    { formation: '2-1-1', player_ids: [-1, 2, 3, 4, 5] },
    { formation: '2-1-1', player_ids: [1.5, 2, 3, 4, 5] },
    { formation: '2-1-1', player_ids: ['1', 2, 3, 4, 5] },
  ])('recusa %j com 400', (body) => {
    expect(() => lineupPipe.transform(body)).toThrow(BadRequestException);
  });
});
