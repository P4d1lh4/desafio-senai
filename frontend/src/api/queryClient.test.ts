import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { createQueryClient } from './queryClient'

async function requestsUntilFailure(error: Error) {
  const queryFn = vi.fn(() => Promise.reject(error))
  const result = createQueryClient()
    .fetchQuery({ queryKey: ['players'], queryFn })
    .catch((reason: unknown) => reason)
  await vi.runAllTimersAsync()
  expect(await result).toBe(error)
  return queryFn.mock.calls.length
}

describe('createQueryClient', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('retries a network failure once', async () => {
    const offline = new ApiError(null, 'Não foi possível conectar à API.')

    expect(await requestsUntilFailure(offline)).toBe(2)
  })

  it('shows API refusals and server errors after a single request', async () => {
    for (const status of [400, 404, 409, 500]) {
      const refusal = new ApiError(status, 'Jogador não encontrado.')

      expect(await requestsUntilFailure(refusal)).toBe(1)
    }
  })
})
