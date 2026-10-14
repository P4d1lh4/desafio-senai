import { Prisma } from '@prisma/client';
import { uniqueViolationMessage } from './unique-violation';

function prismaError(
  code: string,
  meta?: Record<string, unknown>,
): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('falha simulada', {
    code,
    clientVersion: Prisma.prismaVersion.client,
    meta,
  });
}

describe('uniqueViolationMessage', () => {
  it.each([
    [['nome_normalizado'], 'Já existe um clube com esse nome.'],
    [['sigla'], 'Já existe um clube com essa sigla.'],
    [['jogador_id'], 'O registro conflita com outro já gravado.'],
    [undefined, 'O registro conflita com outro já gravado.'],
  ])('traduz P2002 em %j para %j', (target, message) => {
    expect(
      uniqueViolationMessage(
        prismaError('P2002', { modelName: 'Club', target }),
      ),
    ).toBe(message);
  });

  it.each([
    ['outro código do Prisma', prismaError('P2025')],
    ['erro comum', new Error('P2002')],
  ])('ignora %s', (_label, error) => {
    expect(uniqueViolationMessage(error)).toBeNull();
  });
});
