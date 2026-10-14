import { BadRequestException } from '@nestjs/common';
import type { z } from 'zod';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import { createClubSchema, listClubsQuerySchema } from './clubs.schemas';

function parse<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  return new ZodValidationPipe(schema).transform(value);
}

describe('createClubSchema (Limites de cada campo)', () => {
  it('normaliza os espaços do nome e ignora o caixa enviado', () => {
    expect(
      parse(createClubSchema, {
        name: '  Águias   FC ',
        acronym: 'AGU',
        cash: 1000,
      }),
    ).toEqual({ name: 'Águias FC', acronym: 'AGU' });
  });

  it.each([
    { name: 'Águias FC', acronym: 'GAU' },
    { name: 'Águias FC', acronym: ' AGU' },
    { name: 'Águias FC', acronym: 'agu' },
    { name: 'Águias FC' },
    { name: 'Águias FC', acronym: null },
    { name: 'Águias', acronym: 'AGU' },
    { name: 'Águias FC 2', acronym: 'AGU' },
    { name: '   ', acronym: 'AGU' },
    { name: 'Águias\tFC', acronym: 'AGU' },
    { name: 10, acronym: 'AGU' },
  ])('recusa %j com 400', (body) => {
    expect(() => parse(createClubSchema, body)).toThrow(BadRequestException);
  });
});

describe('listClubsQuerySchema', () => {
  it.each([
    [{}, 'name'],
    [{ sort: 'net_worth_desc' }, 'net_worth_desc'],
    [{ sort: 'net_worth_asc' }, 'net_worth_asc'],
  ])('lê %j', (query, sort) => {
    expect(parse(listClubsQuerySchema, query)).toEqual({ sort });
  });

  it.each(['NAME', '', 'name,net_worth_asc', 'patrimonio'])(
    'recusa sort=%j com 400',
    (sort) => {
      expect(() => parse(listClubsQuerySchema, { sort })).toThrow(
        BadRequestException,
      );
    },
  );
});
