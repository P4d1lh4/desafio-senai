import { BadRequestException } from '@nestjs/common';
import type { z } from 'zod';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  conditionChangeSchema,
  createPlayerSchema,
  listPlayersQuerySchema,
  updatePlayerSchema,
} from './players.schemas';

const meiaLua = {
  name: 'Meia Lua',
  position: 'MEI',
  agility: 85,
  age: 25,
  pace: 70,
  shooting: 68,
  passing: 82,
  dribbling: 79,
  defending: 55,
  physical: 64,
  potential: 86,
};

function parse<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  return new ZodValidationPipe(schema).transform(value);
}

describe('createPlayerSchema (Limites de cada campo)', () => {
  it('agrupa os atributos e ignora campos calculados ou controlados (V7)', () => {
    expect(
      parse(createPlayerSchema, {
        ...meiaLua,
        name: '  Meia   Lua ',
        base_value: 999,
        condition: 'DOENTE',
        club_id: 1,
      }),
    ).toEqual({
      name: 'Meia Lua',
      position: 'MEI',
      agility: 85,
      age: 25,
      potential: 86,
      attributes: {
        pace: 70,
        shooting: 68,
        passing: 82,
        dribbling: 79,
        defending: 55,
        physical: 64,
      },
    });
  });

  it.each([
    ['agilidade 85 com 35 anos', { agility: 85, age: 35, potential: 82 }],
    [
      'soma dos atributos igual a 480',
      {
        pace: 80,
        shooting: 80,
        passing: 80,
        dribbling: 80,
        defending: 80,
        physical: 80,
        potential: 80,
      },
    ],
    [
      'potencial igual ao maior atributo com 33 anos',
      { age: 33, potential: 82 },
    ],
    [
      'potencial maior que o maior atributo com 32 anos',
      { age: 32, potential: 99 },
    ],
    ['limites mínimos', { agility: 1, age: 16, pace: 1, potential: 82 }],
  ])('aceita %s', (_label, change) => {
    expect(() =>
      parse(createPlayerSchema, { ...meiaLua, ...change }),
    ).not.toThrow();
  });

  it.each([
    ['agilidade 86 com 35 anos', { agility: 86, age: 35, potential: 82 }],
    [
      'soma dos atributos 481',
      {
        pace: 80,
        shooting: 80,
        passing: 80,
        dribbling: 80,
        defending: 80,
        physical: 81,
        potential: 81,
      },
    ],
    ['potencial menor que o maior atributo', { potential: 81 }],
    [
      'potencial acima do maior atributo com 33 anos',
      { age: 33, potential: 86 },
    ],
    ['posição em minúsculas', { position: 'mei' }],
    ['nome com dígito', { name: 'Meia Lua 2' }],
    ['nome de uma palavra', { name: 'MeiaLua' }],
    ['nome vazio', { name: '   ' }],
    ['agilidade em texto', { agility: '85' }],
    ['idade fracionária', { age: 25.5 }],
    ['idade 15', { age: 15 }],
    ['idade 46', { age: 46 }],
    ['agilidade 101', { agility: 101 }],
    ['atributo 0', { pace: 0 }],
    ['atributo 100', { pace: 100 }],
    ['potencial nulo', { potential: null }],
  ])('recusa %s com 400', (_label, change) => {
    expect(() => parse(createPlayerSchema, { ...meiaLua, ...change })).toThrow(
      BadRequestException,
    );
  });

  it('recusa campo obrigatório enviado com outro nome', () => {
    const { agility, ...withoutAgility } = meiaLua;

    expect(() =>
      parse(createPlayerSchema, { ...withoutAgility, Agility: agility }),
    ).toThrow(BadRequestException);
  });
});

describe('updatePlayerSchema (RN08)', () => {
  const edit = { name: 'Davi Melo', position: 'MEI', agility: 70, age: 23 };

  it('aceita a edição e ignora indicadores e valor base', () => {
    expect(
      parse(updatePlayerSchema, { ...edit, pace: 10, base_value: 1 }),
    ).toEqual(edit);
  });

  it.each([
    ['sem a idade', { name: 'Davi Melo', position: 'MEI', agility: 70 }],
    ['agilidade 90 com 36 anos', { ...edit, agility: 90, age: 36 }],
  ])('recusa %s com 400', (_label, body) => {
    expect(() => parse(updatePlayerSchema, body)).toThrow(BadRequestException);
  });
});

describe('conditionChangeSchema', () => {
  it('ignora campos de outros endpoints', () => {
    expect(
      parse(conditionChangeSchema, { condition: 'DOENTE', name: 'x' }),
    ).toEqual({ condition: 'DOENTE' });
  });

  it.each([{}, { condition: null }, { condition: 'apto' }])(
    'recusa %j com 400',
    (body) => {
      expect(() => parse(conditionChangeSchema, body)).toThrow(
        BadRequestException,
      );
    },
  );
});

describe('listPlayersQuerySchema (Filtros e query params aceitos)', () => {
  it('usa os padrões e ignora parâmetros fora da tabela', () => {
    expect(parse(listPlayersQuerySchema, { foo: 'bar' })).toEqual({
      sort: ['name'],
      page: 1,
      limit: 10,
    });
  });

  it('lê todos os filtros combinados', () => {
    expect(
      parse(listPlayersQuerySchema, {
        search: '  meia   lua ',
        position: 'MEI',
        condition: 'APTO',
        free: 'false',
        club_id: '3',
        min_age: '16',
        max_age: '45',
        min_value: '0.5',
        max_value: '550',
        sort: 'value_desc,age_asc',
        page: '2',
        limit: '50',
      }),
    ).toEqual({
      search: 'meia lua',
      position: 'MEI',
      condition: 'APTO',
      free: false,
      club_id: 3,
      min_age: 16,
      max_age: 45,
      min_value: 50,
      max_value: 55000,
      sort: ['value_desc', 'age_asc'],
      page: 2,
      limit: 50,
    });
  });

  it.each([
    { position: 'mei' },
    { position: '' },
    { condition: 'apto' },
    { free: 'TRUE' },
    { sort: 'POSITION' },
    { sort: 'value_asc,value_desc' },
    { sort: 'name,name' },
    { sort: 'name,age_asc,position' },
    { sort: 'name,' },
    { sort: 'name, age_asc' },
    { sort: '' },
    { free: 'true', club_id: '1' },
    { min_age: '30', max_age: '20' },
    { min_value: '50', max_value: '10' },
    { min_age: '15' },
    { max_value: '550.01' },
    { min_value: '10.555' },
    { club_id: '01' },
    { page: '0' },
    { limit: '0' },
    { limit: '51' },
    { search: ' a ' },
    { search: '' },
    { search: 'a'.repeat(101) },
    { search: 'meia\tlua' },
  ])('recusa %j com 400', (query) => {
    expect(() => parse(listPlayersQuerySchema, query)).toThrow(
      BadRequestException,
    );
  });

  it('aceita free=false junto com club_id', () => {
    expect(
      parse(listPlayersQuerySchema, { free: 'false', club_id: '1' }),
    ).toMatchObject({ free: false, club_id: 1 });
  });
});
