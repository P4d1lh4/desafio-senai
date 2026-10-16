import { Prisma } from '@prisma/client';
import { lockPlayers } from './player.record';

function recordingTransaction(queries: Prisma.Sql[]): Prisma.TransactionClient {
  const $queryRaw = (
    strings: TemplateStringsArray,
    ...values: Prisma.Sql[]
  ): Promise<unknown[]> => {
    queries.push(Prisma.sql(strings, ...values));
    return Promise.resolve([]);
  };
  return { $queryRaw } as unknown as Prisma.TransactionClient;
}

describe('lockPlayers', () => {
  it('trava os jogadores em ordem de id com FOR NO KEY UPDATE, numa só consulta parametrizada', async () => {
    const queries: Prisma.Sql[] = [];

    await lockPlayers(recordingTransaction(queries), [9, 2, 5]);

    expect(queries).toHaveLength(1);
    expect(queries[0].text).toBe(
      'SELECT id FROM jogadores WHERE id IN ($1,$2,$3) ORDER BY id FOR NO KEY UPDATE',
    );
    expect(new Set(queries[0].values)).toEqual(new Set([2, 5, 9]));
  });
});
