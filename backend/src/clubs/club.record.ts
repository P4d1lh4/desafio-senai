import type { Club, Prisma } from '@prisma/client';
import { NotFoundError } from '../domain/errors';

export async function findClub(
  db: Prisma.TransactionClient,
  id: number,
): Promise<Club> {
  const club = await db.club.findUnique({ where: { id } });
  if (club === null) {
    throw new NotFoundError(`Clube ${id} não encontrado.`);
  }
  return club;
}
