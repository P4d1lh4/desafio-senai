import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { saveFile } from '../saveFile'
import { apiDownload, apiRequest, type QueryParams } from './client'
import { queryKeys } from './queryKeys'
import {
  TRANSACTION_TYPES,
  type Purchase,
  type PurchaseInput,
  type Sale,
  type TransactionFilters,
  type TransactionHistory,
} from './types'
import { useApiMutation } from './useApiMutation'

function toTransactionQuery({
  types,
  player_id,
}: TransactionFilters): QueryParams {
  const selectedTypes = TRANSACTION_TYPES.filter((type) => types.includes(type))
  return {
    type: selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
    player_id,
  }
}

export const marketApi = {
  buy: (playerId: number, input: PurchaseInput) =>
    apiRequest<Purchase>(`/players/${playerId}/buy`, {
      method: 'POST',
      body: input,
    }),
  sell: (playerId: number) =>
    apiRequest<Sale>(`/players/${playerId}/sell`, { method: 'POST' }),
  transactions: (clubId: number, filters: TransactionFilters) =>
    apiRequest<TransactionHistory>(`/clubs/${clubId}/transactions`, {
      query: toTransactionQuery(filters),
    }),
  exportTransactions: (clubId: number, filters: TransactionFilters) =>
    apiDownload(
      `/clubs/${clubId}/transactions/export`,
      toTransactionQuery(filters),
    ),
}

export function useBuyPlayer(playerId: number) {
  return useApiMutation({
    mutationFn: (input: PurchaseInput) => marketApi.buy(playerId, input),
    invalidates: [queryKeys.players.all, queryKeys.clubs.all],
  })
}

export function useSellPlayer(playerId: number) {
  return useApiMutation<Sale, void>({
    mutationFn: () => marketApi.sell(playerId),
    invalidates: [queryKeys.players.all, queryKeys.clubs.all],
  })
}

export function useTransactions(clubId: number, filters: TransactionFilters) {
  return useQuery({
    queryKey: queryKeys.clubs.transactions(clubId, filters),
    queryFn: () => marketApi.transactions(clubId, filters),
    placeholderData: keepPreviousData,
  })
}

export function useExportTransactions(clubId: number) {
  return useApiMutation({
    mutationFn: async (filters: TransactionFilters) => {
      const file = await marketApi.exportTransactions(clubId, filters)
      saveFile(file, `historico-clube-${clubId}.csv`)
    },
    invalidates: [],
  })
}
