import { type ComponentType, useState } from 'react'
import { useClubs } from '../api/clubs'
import { usePlayers } from '../api/players'
import {
  type Club,
  type Player,
  PLAYER_SORTS,
  type PlayerSort,
} from '../api/types'
import { Button } from '../components/Button'
import { ConditionBadge } from '../components/ConditionBadge'
import { type Column, DataTable } from '../components/DataTable'
import { FormField, SelectInput } from '../components/FormField'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { Panel } from '../components/Panel'
import { formatMoney } from '../format'
import { PLAYER_SORT_LABELS } from '../labels'
import { BuyPlayerDialog } from './players/BuyPlayerDialog'
import { ConditionDialog } from './players/ConditionDialog'
import { CreatePlayerDialog } from './players/CreatePlayerDialog'
import { DeletePlayerDialog } from './players/DeletePlayerDialog'
import { EditPlayerDialog } from './players/EditPlayerDialog'
import { PlayerFilters } from './players/PlayerFilters'
import type { PlayerFilterQuery } from './players/playerFilterSchema'

const PAGE_SIZE = 10

const PLAYER_DIALOGS = {
  edit: EditPlayerDialog,
  condition: ConditionDialog,
  buy: BuyPlayerDialog,
  delete: DeletePlayerDialog,
} satisfies Record<
  string,
  ComponentType<{ player: Player; onClose: () => void }>
>

type PlayerAction =
  { kind: 'create' } | { kind: keyof typeof PLAYER_DIALOGS; player: Player }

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
  const [action, setAction] = useState<PlayerAction | null>(null)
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

  const closeDialog = () => setAction(null)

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
    {
      header: 'Ações',
      cell: (player) => (
        <div className="flex gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAction({ kind: 'edit', player })}
          >
            Editar
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAction({ kind: 'condition', player })}
          >
            Condição
          </Button>
          {player.club_id === null && (
            <>
              <Button
                size="sm"
                onClick={() => setAction({ kind: 'buy', player })}
              >
                Comprar
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setAction({ kind: 'delete', player })}
              >
                Excluir
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]

  function renderDialog() {
    if (!action) {
      return null
    }
    if (action.kind === 'create') {
      return <CreatePlayerDialog onClose={closeDialog} />
    }
    const Dialog = PLAYER_DIALOGS[action.kind]
    return <Dialog player={action.player} onClose={closeDialog} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jogadores"
        description="Cadastre, filtre e negocie os jogadores da liga."
        actions={
          <Button onClick={() => setAction({ kind: 'create' })}>
            Novo jogador
          </Button>
        }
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
      {renderDialog()}
    </div>
  )
}
