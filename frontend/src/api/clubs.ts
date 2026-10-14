import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiRequest } from './client'
import { queryKeys } from './queryKeys'
import type { Club, ClubCreateInput, ClubDetail, ClubSort } from './types'
import { useApiMutation } from './useApiMutation'

export const clubsApi = {
  list: (sort: ClubSort) => apiRequest<Club[]>('/clubs', { query: { sort } }),
  get: (clubId: number) => apiRequest<ClubDetail>(`/clubs/${clubId}`),
  create: (input: ClubCreateInput) =>
    apiRequest<Club>('/clubs', { method: 'POST', body: input }),
}

export function useClubs(sort: ClubSort = 'name') {
  return useQuery({
    queryKey: queryKeys.clubs.list(sort),
    queryFn: () => clubsApi.list(sort),
    placeholderData: keepPreviousData,
  })
}

export function useClub(clubId: number) {
  return useQuery({
    queryKey: queryKeys.clubs.detail(clubId),
    queryFn: () => clubsApi.get(clubId),
  })
}

export function useCreateClub() {
  return useApiMutation({
    mutationFn: (input: ClubCreateInput) => clubsApi.create(input),
    invalidates: [queryKeys.clubs.all, queryKeys.standings],
  })
}
