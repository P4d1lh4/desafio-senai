import type { ClubSort, PlayerListQuery, TransactionFilters } from './types'

export const queryKeys = {
  players: {
    all: ['players'] as const,
    list: (query: PlayerListQuery) => ['players', 'list', query] as const,
  },
  clubs: {
    all: ['clubs'] as const,
    list: (sort: ClubSort) => ['clubs', 'list', sort] as const,
    detail: (clubId: number) => ['clubs', 'detail', clubId] as const,
    transactions: (clubId: number, filters: TransactionFilters) =>
      ['clubs', 'detail', clubId, 'transactions', filters] as const,
    lineup: (clubId: number) => ['clubs', 'detail', clubId, 'lineup'] as const,
  },
  matches: {
    all: ['matches'] as const,
    list: (clubId: number | undefined) =>
      ['matches', 'list', clubId ?? 'all'] as const,
    detail: (matchId: number) => ['matches', 'detail', matchId] as const,
  },
  standings: ['standings'] as const,
}
