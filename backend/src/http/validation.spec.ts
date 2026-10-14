import { BadRequestException, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { ParseIdPipe } from './parse-id.pipe';
import {
  bodyId,
  brasiliaDateTime,
  normalizedText,
  queryAmount,
  queryBoolean,
  queryInteger,
  queryList,
} from './schemas';
import { ZodValidationPipe } from './zod-validation.pipe';

function parse<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
): z.output<Schema> {
  return new ZodValidationPipe(schema).transform(value);
}

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    if (error instanceof BadRequestException) {
      const response = error.getResponse() as { message: string[] };
      return response.message.join('; ');
    }
    throw error;
  }
  throw new Error('a validação deveria ter recusado o valor');
}

describe('ZodValidationPipe com corpo de objeto (V1, V2, V6 e V7)', () => {
  const body = z.object({ name: normalizedText(), age: z.int() });

  it('normaliza o nome, aceita 50.0 como inteiro e ignora campos desconhecidos', () => {
    expect(
      parse(body, { name: '  Meia   Zeta ', age: 50.0, base_value: 99 }),
    ).toEqual({ name: 'Meia Zeta', age: 50 });
  });

  it.each([
    ['um array', []],
    ['um texto', 'x'],
    ['um número', 10],
    ['nada', undefined],
    ['idade em texto', { name: 'Meia Lua', age: '15' }],
    ['idade fracionária', { name: 'Meia Lua', age: 50.5 }],
    ['nome nulo', { name: null, age: 20 }],
    ['nome ausente', { age: 20 }],
    ['nome só com espaços', { name: '   ', age: 20 }],
    ['nome com tabulação', { name: 'Meia\tLua', age: 20 }],
    ['campo com outro nome', { Name: 'Meia Lua', age: 20 }],
  ])('recusa %s com 400', (_label, value) => {
    expect(() => parse(body, value)).toThrow(BadRequestException);
  });

  it('diz na mensagem qual campo foi recusado', () => {
    expect(
      messageOf(() => parse(body, { name: 'Meia Lua', age: '15' })),
    ).toMatch(/^age: /);
  });
});

describe('bodyId (Limites de cada campo)', () => {
  it.each([0, -1, 1.5, '1', 2_147_483_648])('recusa %j', (value) => {
    expect(() => parse(bodyId(), value)).toThrow(BadRequestException);
  });

  it('aceita inteiro positivo', () => {
    expect(parse(bodyId(), 2_147_483_647)).toBe(2_147_483_647);
  });
});

describe('brasiliaDateTime (RN01)', () => {
  it('converte para o instante', () => {
    expect(
      parse(brasiliaDateTime(), '2027-03-02T10:15-03:00').toISOString(),
    ).toBe('2027-03-02T13:15:00.000Z');
  });

  it.each(['2027-03-02T10:15', '2027-02-30T10:15-03:00', 20270302])(
    'recusa %j',
    (value) => {
      expect(() => parse(brasiliaDateTime(), value)).toThrow(
        BadRequestException,
      );
    },
  );
});

describe('query params (Filtros e query params aceitos)', () => {
  it.each([
    ['25', 25],
    ['16', 16],
    ['45', 45],
  ])('queryInteger aceita %s', (text, value) => {
    expect(parse(queryInteger(16, 45), text)).toBe(value);
  });

  it.each(['', '01', '0', '-1', '+1', '1.5', '1e2', ' 25', '15', '46', 'abc'])(
    'queryInteger(16, 45) recusa %j',
    (text) => {
      expect(() => parse(queryInteger(16, 45), text)).toThrow(
        BadRequestException,
      );
    },
  );

  it.each([
    ['10', 1000],
    ['10.5', 1050],
    ['10.55', 1055],
    ['0.5', 50],
    ['0', 0],
    ['550', 55000],
  ])('queryAmount lê %s como %i centavos', (text, cents) => {
    expect(parse(queryAmount(55000), text)).toBe(cents);
  });

  it.each(['', '550.01', '10.555', '-1', '01', '00.5', '.5', '1e2', '10,5'])(
    'queryAmount recusa %j',
    (text) => {
      expect(() => parse(queryAmount(55000), text)).toThrow(
        BadRequestException,
      );
    },
  );

  it.each([
    ['true', true],
    ['false', false],
  ])('queryBoolean lê %s', (text, value) => {
    expect(parse(queryBoolean(), text)).toBe(value);
  });

  it.each(['TRUE', '1', ''])('queryBoolean recusa %j', (text) => {
    expect(() => parse(queryBoolean(), text)).toThrow(BadRequestException);
  });

  it('queryList separa valores por vírgula', () => {
    expect(parse(queryList(['COMPRA', 'VENDA']), 'VENDA,COMPRA')).toEqual([
      'VENDA',
      'COMPRA',
    ]);
  });

  it.each(['', 'COMPRA,COMPRA', 'COMPRA,venda', 'COMPRA,', 'COMPRA, VENDA'])(
    'queryList recusa %j',
    (text) => {
      expect(() => parse(queryList(['COMPRA', 'VENDA']), text)).toThrow(
        BadRequestException,
      );
    },
  );
});

describe('ParseIdPipe (V8)', () => {
  const pipe = new ParseIdPipe();

  it.each([
    ['1', 1],
    ['2147483647', 2147483647],
  ])('aceita %s', (text, id) => {
    expect(pipe.transform(text)).toBe(id);
  });

  it.each(['abc', '0', '-1', '1.5', '01', '2147483648', ''])(
    'responde 404 para %j',
    (text) => {
      expect(() => pipe.transform(text)).toThrow(NotFoundException);
    },
  );
});
