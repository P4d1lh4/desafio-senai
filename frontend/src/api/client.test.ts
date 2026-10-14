import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL } from '../config'
import { ApiError, apiDownload, apiRequest } from './client'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubFetch(result: Response | Error) {
  const fetchMock = vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('requests the path under the API base URL, skipping empty query values', async () => {
    const fetchMock = stubFetch(jsonResponse(200, [{ id: 1, name: 'Ana' }]))

    const players = await apiRequest('/players', {
      query: {
        page: 2,
        search: 'Ana',
        free_only: true,
        club_id: '',
        age_min: undefined,
      },
    })

    expect(players).toEqual([{ id: 1, name: 'Ana' }])
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/players?page=2&search=Ana&free_only=true`,
      { method: 'GET' },
    )
  })

  it('sends the body as JSON', async () => {
    const fetchMock = stubFetch(jsonResponse(201, { id: 7 }))

    await apiRequest('/clubs', { method: 'POST', body: { name: 'Delta FC' } })

    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/clubs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":"Delta FC"}',
    })
  })

  it('resolves to undefined on 204 No Content', async () => {
    stubFetch(new Response(null, { status: 204 }))

    await expect(
      apiRequest('/players/3', { method: 'DELETE' }),
    ).resolves.toBeUndefined()
  })

  it('throws ApiError with the status and the message from the error body', async () => {
    stubFetch(jsonResponse(409, { message: 'Elenco cheio.' }))

    const error = await apiRequest('/clubs/1/purchases', {
      method: 'POST',
      body: {},
    }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: 'Elenco cheio.' })
  })

  it('falls back to a generic message when the error body has no message', async () => {
    stubFetch(new Response('Bad Gateway', { status: 502 }))

    const error = await apiRequest('/standings').catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 502,
      message: 'A API respondeu com erro (HTTP 502).',
    })
  })

  it('turns a network failure into ApiError without status', async () => {
    stubFetch(new TypeError('Failed to fetch'))

    const error = await apiRequest('/clubs').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: null,
      message:
        'Não foi possível conectar à API. Verifique se o backend está em execução.',
    })
  })
})

describe('apiDownload', () => {
  it('requests the file with the query and resolves to its content', async () => {
    const csv = 'data_hora;tipo\n2026-11-05T16:40:00-03:00;VENDA\n'
    const fetchMock = stubFetch(
      new Response(csv, {
        status: 200,
        headers: { 'Content-Type': 'text/csv' },
      }),
    )

    const file = await apiDownload('/clubs/1/transactions/export', {
      type: 'VENDA',
      player_id: undefined,
    })

    expect(await file.text()).toBe(csv)
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/clubs/1/transactions/export?type=VENDA`,
      { method: 'GET' },
    )
  })

  it('throws ApiError with the message of the JSON error body', async () => {
    stubFetch(jsonResponse(404, { message: 'Jogador não encontrado.' }))

    const error = await apiDownload('/clubs/1/transactions/export', {
      player_id: 9,
    }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 404,
      message: 'Jogador não encontrado.',
    })
  })
})
