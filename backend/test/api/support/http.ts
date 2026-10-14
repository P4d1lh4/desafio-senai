import type { Json } from './json';

export const API_URL = (
  process.env.API_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 10_000;

export interface ApiResponse {
  status: number;
  headers: Headers;
  text: string;
  bytes: Buffer;
  body: Json | undefined;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function send(
  method: Method,
  path: string,
  rawBody?: string,
): Promise<ApiResponse> {
  const headers: Record<string, string> = { Accept: '*/*' };
  if (rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: rawBody,
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw new Error(`${method} ${API_URL}${path} sem resposta: ${cause}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const text = bytes.toString('utf8');
  return {
    status: response.status,
    headers: response.headers,
    text,
    bytes,
    body: parseJson(text),
  };
}

function parseJson(text: string): Json | undefined {
  if (text === '') {
    return undefined;
  }
  try {
    return JSON.parse(text) as Json;
  } catch {
    return undefined;
  }
}

const encode = (body: unknown): string => JSON.stringify(body);

export const api = {
  get: (path: string): Promise<ApiResponse> => send('GET', path),
  delete: (path: string): Promise<ApiResponse> => send('DELETE', path),
  post: (path: string, body?: unknown): Promise<ApiResponse> =>
    send('POST', path, body === undefined ? undefined : encode(body)),
  put: (path: string, body: unknown): Promise<ApiResponse> =>
    send('PUT', path, encode(body)),
  patch: (path: string, body: unknown): Promise<ApiResponse> =>
    send('PATCH', path, encode(body)),
  raw: (method: Method, path: string, rawBody: string): Promise<ApiResponse> =>
    send(method, path, rawBody),
};

export function contentType(response: ApiResponse): string {
  return response.headers.get('content-type') ?? '';
}

export function locationOf(response: ApiResponse): string {
  return response.headers.get('location') ?? '';
}

export function expectJsonContentType(response: ApiResponse): void {
  expect(contentType(response)).toMatch(
    /^application\/json(\s*;\s*charset=utf-8)?$/i,
  );
}

export function expectLocation(response: ApiResponse, path: string): void {
  const location = locationOf(response);
  const pathname = /^https?:\/\//i.test(location)
    ? new URL(location).pathname
    : location;
  expect(pathname).toBe(new URL(API_URL).pathname + path);
}
