import {
  type QueryClient,
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useRef } from 'react'

interface ApiMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>
  invalidates: readonly QueryKey[]
  onSuccess?: (data: TData, queryClient: QueryClient) => void
}

export interface ApiMutation<TData, TVariables> {
  submit: (variables: TVariables) => void
  isPending: boolean
  isSuccess: boolean
  error: Error | null
  data: TData | undefined
  reset: () => void
}

export function useApiMutation<TData, TVariables>({
  mutationFn,
  invalidates,
  onSuccess,
}: ApiMutationOptions<TData, TVariables>): ApiMutation<TData, TVariables> {
  const queryClient = useQueryClient()
  const { mutate, isPending, isSuccess, error, data, reset } = useMutation<
    TData,
    Error,
    TVariables
  >({
    mutationFn,
    onSuccess: (result) => {
      onSuccess?.(result, queryClient)
      for (const queryKey of invalidates) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
  })
  const inFlight = useRef(false)

  function submit(variables: TVariables) {
    if (inFlight.current) {
      return
    }
    inFlight.current = true
    mutate(variables, {
      onSettled: () => {
        inFlight.current = false
      },
    })
  }

  return { submit, isPending, isSuccess, error, data, reset }
}
