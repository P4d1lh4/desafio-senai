import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

const NETWORK_RETRIES = 1

function retryNetworkFailure(failureCount: number, error: Error): boolean {
  return (
    error instanceof ApiError &&
    error.status === null &&
    failureCount < NETWORK_RETRIES
  )
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: retryNetworkFailure, refetchOnWindowFocus: false },
    },
  })
}
