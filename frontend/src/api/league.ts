import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiRequest } from './client'
import { queryKeys } from './queryKeys'
import type {
  Lineup,
  LineupInput,
  Match,
  MatchInput,
  MatchSummary,
  Standing,
} from './types'
import { useApiMutation } from './useApiMutation'

export const leagueApi = {
  lineup: (clubId: number) => apiRequest<Lineup>(`/clubs/${clubId}/lineup`),
  saveLineup: (clubId: number, input: LineupInput) =>
    apiRequest<Lineup>(`/clubs/${clubId}/lineup`, {
      method: 'PUT',
      body: input,
    }),
  playMatch: (input: MatchInput) =>
    apiRequest<Match>('/matches', { method: 'POST', body: input }),
  matches: (clubId: number | undefined) =>
    apiRequest<MatchSummary[]>('/matches', { query: { club_id: clubId } }),
  match: (matchId: number) => apiRequest<Match>(`/matches/${matchId}`),
  standings: () => apiRequest<Standing[]>('/standings'),
}

export function useLineup(clubId: number) {
  return useQuery({
    queryKey: queryKeys.clubs.lineup(clubId),
    queryFn: () => leagueApi.lineup(clubId),
  })
}

export function useSaveLineup(clubId: number) {
  return useApiMutation({
    mutationFn: (input: LineupInput) => leagueApi.saveLineup(clubId, input),
    invalidates: [],
    onSuccess: (lineup, queryClient) => {
      queryClient.setQueryData(queryKeys.clubs.lineup(clubId), lineup)
    },
  })
}

export function usePlayMatch() {
  return useApiMutation({
    mutationFn: (input: MatchInput) => leagueApi.playMatch(input),
    invalidates: [queryKeys.matches.all, queryKeys.standings],
  })
}

export function useMatches(clubId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.matches.list(clubId),
    queryFn: () => leagueApi.matches(clubId),
    placeholderData: keepPreviousData,
  })
}

export function useMatch(matchId: number) {
  return useQuery({
    queryKey: queryKeys.matches.detail(matchId),
    queryFn: () => leagueApi.match(matchId),
  })
}

export function useStandings() {
  return useQuery({
    queryKey: queryKeys.standings,
    queryFn: () => leagueApi.standings(),
  })
}
