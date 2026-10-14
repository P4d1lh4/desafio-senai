import { API_BASE_URL } from '../config'

type QueryValue = string | number | boolean | undefined

export type QueryParams = Record<string, QueryValue>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: QueryParams
  body?: unknown
}

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar à API. Verifique se o backend está em execução.'

export class ApiError extends Error {
  readonly status: number | null

  constructor(status: number | null, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
  }
}

function buildUrl(path: string, query: QueryParams = {}) {
  const url = new URL(`${API_BASE_URL}${path}`)
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

async function readErrorMessage(response: Response) {
  const body: unknown = await response.json().catch(() => undefined)
  const message =
    typeof body === 'object' && body !== null && 'message' in body
      ? body.message
      : undefined
  return typeof message === 'string' && message.trim() !== ''
    ? message
    : `A API respondeu com erro (HTTP ${response.status}).`
}

async function send(
  path: string,
  { method = 'GET', query, body }: RequestOptions,
): Promise<Response> {
  const init: RequestInit =
    body === undefined
      ? { method }
      : {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }

  const response = await fetch(buildUrl(path, query), init).catch(
    (error: unknown) => {
      throw new ApiError(null, NETWORK_ERROR_MESSAGE, { cause: error })
    },
  )

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response))
  }
  return response
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await send(path, options)
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export async function apiDownload(
  path: string,
  query?: QueryParams,
): Promise<Blob> {
  const response = await send(path, { query })
  return response.blob()
}
