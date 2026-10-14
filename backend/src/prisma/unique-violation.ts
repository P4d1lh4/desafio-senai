import { Prisma } from '@prisma/client';

const UNIQUE_VIOLATION = 'P2002';
const FALLBACK_MESSAGE = 'O registro conflita com outro já gravado.';

const MESSAGE_BY_UNIQUE_COLUMN: Readonly<Record<string, string>> = {
  nome_normalizado: 'Já existe um clube com esse nome.',
  sigla: 'Já existe um clube com essa sigla.',
};

function violatedColumns(
  error: Prisma.PrismaClientKnownRequestError,
): string[] {
  const target = error.meta?.target;
  return Array.isArray(target) ? target.map(String) : [];
}

export function uniqueViolationMessage(error: unknown): string | null {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== UNIQUE_VIOLATION
  ) {
    return null;
  }
  const column = violatedColumns(error).find(
    (name) => name in MESSAGE_BY_UNIQUE_COLUMN,
  );
  return column === undefined
    ? FALLBACK_MESSAGE
    : MESSAGE_BY_UNIQUE_COLUMN[column];
}
