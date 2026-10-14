import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiRequest } from './client'
import { queryKeys } from './queryKeys'
import type {
  Condition,
  Player,
  PlayerCreateInput,
  PlayerListQuery,
  PlayerPage,
  PlayerUpdateInput,
} from './types'
import { useApiMutation } from './useApiMutation'

export const playersApi = {
  list: (query: PlayerListQuery) =>
    apiRequest<PlayerPage>('/players', { query: { ...query } }),
  create: (input: PlayerCreateInput) =>
    apiRequest<Player>('/players', { method: 'POST', body: input }),
  update: (playerId: number, input: PlayerUpdateInput) =>
    apiRequest<Player>(`/players/${playerId}`, { method: 'PUT', body: input }),
  changeCondition: (playerId: number, condition: Condition) =>
    apiRequest<Player>(`/players/${playerId}/condition`, {
      method: 'PATCH',
      body: { condition },
    }),
  remove: (playerId: number) =>
    apiRequest<void>(`/players/${playerId}`, { method: 'DELETE' }),
}

export function usePlayers(query: PlayerListQuery) {
  return useQuery({
    queryKey: queryKeys.players.list(query),
    queryFn: () => playersApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useCreatePlayer() {
  return useApiMutation({
    mutationFn: (input: PlayerCreateInput) => playersApi.create(input),
    invalidates: [queryKeys.players.all],
  })
}

export function useUpdatePlayer(playerId: number) {
  return useApiMutation({
    mutationFn: (input: PlayerUpdateInput) =>
      playersApi.update(playerId, input),
    invalidates: [queryKeys.players.all, queryKeys.clubs.all],
  })
}

export function useChangeCondition(playerId: number) {
  return useApiMutation({
    mutationFn: (condition: Condition) =>
      playersApi.changeCondition(playerId, condition),
    invalidates: [queryKeys.players.all, queryKeys.clubs.all],
  })
}

export function useDeletePlayer(playerId: number) {
  return useApiMutation<void, void>({
    mutationFn: () => playersApi.remove(playerId),
    invalidates: [queryKeys.players.all],
  })
}
