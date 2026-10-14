import { BadRequestException } from '@nestjs/common';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import { lineupSchema } from './league.schemas';

const lineupPipe = new ZodValidationPipe(lineupSchema);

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
