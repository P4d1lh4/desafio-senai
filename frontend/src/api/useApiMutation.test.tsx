import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '../test/renderWithProviders'
import { useApiMutation } from './useApiMutation'

function setup(mutationFn: (value: number) => Promise<string>) {
  const queryClient = createTestQueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(
    () => useApiMutation({ mutationFn, invalidates: [['players']] }),
    { wrapper },
  )
  return { result, invalidate }
}

describe('useApiMutation', () => {
  it('sends one request when submit is triggered twice before the first one ends', async () => {
    let finish: (value: string) => void = () => undefined
    const mutationFn = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          finish = resolve
        }),
    )
    const { result } = setup(mutationFn)

    act(() => {
      result.current.submit(1)
      result.current.submit(1)
    })
    await waitFor(() => expect(result.current.isPending).toBe(true))
    expect(mutationFn).toHaveBeenCalledTimes(1)

    await act(async () => finish('ok'))
    await waitFor(() => expect(result.current.data).toBe('ok'))

    act(() => result.current.submit(2))
    await waitFor(() => expect(mutationFn).toHaveBeenCalledTimes(2))
  })

  it('invalidates the listed queries after a success', async () => {
    const { result, invalidate } = setup(() => Promise.resolve('ok'))

    act(() => result.current.submit(1))

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['players'] }),
    )
  })

  it('exposes the API message and does not invalidate after a failure', async () => {
    const { result, invalidate } = setup(() =>
      Promise.reject(new Error('Elenco cheio.')),
    )

    act(() => result.current.submit(1))

    await waitFor(() =>
      expect(result.current.error?.message).toBe('Elenco cheio.'),
    )
    expect(invalidate).not.toHaveBeenCalled()
  })
})
