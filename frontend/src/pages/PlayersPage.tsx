import { useState } from 'react'
import { useClubs } from '../api/clubs'
import { usePlayers } from '../api/players'
import {
  type Club,
  type Player,
  PLAYER_SORTS,
  type PlayerSort,
} from '../api/types'
import { ConditionBadge } from '../components/ConditionBadge'
import { type Column, DataTable } from '../components/DataTable'
import { FormField, SelectInput } from '../components/FormField'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { Panel } from '../components/Panel'
import { formatMoney } from '../format'
import { PLAYER_SORT_LABELS } from '../labels'
import { PlayerFilters } from './players/PlayerFilters'
import type { PlayerFilterQuery } from './players/playerFilterSchema'

const PAGE_SIZE = 10

function clubLabel(clubId: number | null, clubs: readonly Club[] | undefined) {
  if (clubId === null) {
    return <span className="text-slate-500">Livre</span>
  }
  const club = clubs?.find((candidate) => candidate.id === clubId)
  return club ? (
    <abbr title={club.name} className="font-medium no-underline">
      {club.acronym}
    </abbr>
  ) : (
    `Clube ${clubId}`
  )
}

export function PlayersPage() {
  const [filters, setFilters] = useState<PlayerFilterQuery>({})
  const [sort, setSort] = useState<PlayerSort>('name')
  const [page, setPage] = useState(1)
  const clubs = useClubs()
  const players = usePlayers({ ...filters, sort, page, limit: PAGE_SIZE })

  function applyFilters(next: PlayerFilterQuery) {
    setFilters(next)
    setPage(1)
  }

  function changeSort(next: PlayerSort) {
    setSort(next)
    setPage(1)
  }

  const columns: Column<Player>[] = [
    {
      header: 'Nome',
      cell: (player) => (
        <span className="font-medium text-slate-900">{player.name}</span>
      ),
    },
    { header: 'Posição', cell: (player) => player.position },
    { header: 'Overall', cell: (player) => player.overall, align: 'right' },
    { header: 'Agilidade', cell: (player) => player.agility, align: 'right' },
    { header: 'Idade', cell: (player) => player.age, align: 'right' },
    {
      header: 'Condição',
      cell: (player) => <ConditionBadge condition={player.condition} />,
    },
    {
      header: 'Valor base',
      cell: (player) => formatMoney(player.base_value),
      align: 'right',
    },
    {
      header: 'Valor de mercado',
      cell: (player) => formatMoney(player.market_value),
      align: 'right',
    },
    {
      header: 'Clube',
      cell: (player) => clubLabel(player.club_id, clubs.data),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jogadores"
        description="Cadastre, filtre e negocie os jogadores da liga."
      />
      <Panel>
        <PlayerFilters clubs={clubs.data} onApply={applyFilters} />
      </Panel>
      <div className="space-y-3">
        <FormField label="Ordenar por" className="w-full sm:w-64">
          <SelectInput
            value={sort}
            onChange={(event) => changeSort(event.target.value as PlayerSort)}
          >
            {PLAYER_SORTS.map((option) => (
              <option key={option} value={option}>
                {PLAYER_SORT_LABELS[option]}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <DataTable
          caption="Jogadores"
          columns={columns}
          rows={players.data?.data}
          rowKey={(player) => player.id}
          isLoading={players.isPending}
          error={players.error}
          emptyMessage={
            players.data && players.data.meta.total_items > 0
              ? 'Esta página não tem jogadores. Volte para a anterior.'
              : 'Nenhum jogador encontrado.'
          }
          onRetry={() => void players.refetch()}
        />
        {players.data && (
          <Pagination
            page={players.data.meta.page}
            totalPages={players.data.meta.total_pages}
            totalItems={players.data.meta.total_items}
            itemNoun={{
              one: 'jogador encontrado',
              other: 'jogadores encontrados',
            }}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  )
}
