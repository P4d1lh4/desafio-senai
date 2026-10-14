import { z } from 'zod';
import { parseBrasiliaDateTime } from '../domain/datetime';
import { formatCents, parseAmount } from '../domain/money';
import { hasControlCharacters, normalizeSpaces } from '../domain/text';
import { ID_PATTERN, MAX_ID } from './parse-id.pipe';

const QUERY_DECIMAL = /^(0|[1-9][0-9]*)(\.[0-9]{1,2})?$/;

function parsedText<T>(parse: (text: string) => T | null, message: string) {
  return z.string().transform((text, context): T => {
    const value = parse(text);
    if (value === null) {
      context.addIssue({ code: 'custom', message, input: text });
      return z.NEVER;
    }
    return value;
  });
}

export function normalizedText() {
  return z
    .string()
    .refine(
      (text) => !hasControlCharacters(text),
      'não pode ter caracteres de controle, como tabulação ou quebra de linha.',
    )
    .transform(normalizeSpaces)
    .pipe(z.string().min(1, 'é obrigatório.'));
}

export function bodyId() {
  return z.int().min(1).max(MAX_ID);
}

export function brasiliaDateTime() {
  return parsedText(
    parseBrasiliaDateTime,
    'deve ser uma data e hora existente no formato AAAA-MM-DDTHH:MM-03:00.',
  );
}

export function queryInteger(min: number, max: number) {
  return parsedText(
    (text) => (ID_PATTERN.test(text) ? Number(text) : null),
    'deve ser um inteiro positivo, só com dígitos e sem zeros à esquerda.',
  ).pipe(z.number().min(min).max(max));
}

export function queryId() {
  return queryInteger(1, MAX_ID);
}

export function queryAmount(maxCents: number) {
  return parsedText(
    (text) => (QUERY_DECIMAL.test(text) ? parseAmount(text) : null),
    'deve ser um decimal sem sinal com até 2 casas, como 10, 10.5 ou 10.55.',
  ).pipe(
    z.number().max(maxCents, `deve ser no máximo ${formatCents(maxCents)}.`),
  );
}

export function queryBoolean() {
  return z.enum(['true', 'false']).transform((value) => value === 'true');
}

export function queryList<Value extends string>(
  values: readonly [Value, ...Value[]],
) {
  return z
    .string()
    .transform((text) => text.split(','))
    .pipe(
      z
        .array(z.enum(values))
        .refine(
          (items) => new Set(items).size === items.length,
          'não pode repetir valores.',
        ),
    );
}
