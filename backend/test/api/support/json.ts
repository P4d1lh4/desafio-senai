export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };

export type JsonObject = { [key: string]: Json };

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function obj(value: unknown): JsonObject {
  if (!isJsonObject(value)) {
    throw new Error(`esperava um objeto JSON, veio ${JSON.stringify(value)}`);
  }
  return value;
}

export function arr(value: unknown): Json[] {
  if (!Array.isArray(value)) {
    throw new Error(`esperava um array JSON, veio ${JSON.stringify(value)}`);
  }
  return value as Json[];
}

export function num(value: unknown): number {
  if (typeof value !== 'number') {
    throw new Error(`esperava um número JSON, veio ${JSON.stringify(value)}`);
  }
  return value;
}

export function str(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error(`esperava um texto JSON, veio ${JSON.stringify(value)}`);
  }
  return value;
}

export function id(value: unknown): number {
  const n = num(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`esperava um id inteiro positivo, veio ${n}`);
  }
  return n;
}

export function objects(value: unknown): JsonObject[] {
  return arr(value).map(obj);
}

export function ids(value: unknown): number[] {
  return objects(value).map((item) => id(item.id));
}
