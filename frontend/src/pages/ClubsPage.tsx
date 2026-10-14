import { useState } from 'react'
import { Link } from 'react-router'
import { useClubs } from '../api/clubs'
import { type Club, CLUB_SORTS, type ClubSort } from '../api/types'
import { Button } from '../components/Button'
import { type Column, DataTable } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { SortSelect } from '../components/SortSelect'
import { formatMoney } from '../format'
import { CLUB_SORT_LABELS } from '../labels'
import { CreateClubDialog } from './clubs/CreateClubDialog'

const columns: Column<Club>[] = [
  {
    header: 'Nome',
    cell: (club) => (
      <Link
        to={`/clubes/${club.id}`}
        className="font-medium text-brand-700 hover:underline"
      >
        {club.name}
      </Link>
    ),
  },
  { header: 'Sigla', cell: (club) => club.acronym },
  { header: 'Caixa', cell: (club) => formatMoney(club.cash), align: 'right' },
  {
    header: 'Valor do elenco',
    cell: (club) => formatMoney(club.squad_value),
    align: 'right',
  },
  {
    header: 'Patrimônio',
    cell: (club) => (
      <span className="font-semibold text-slate-900">
        {formatMoney(club.net_worth)}
      </span>
    ),
    align: 'right',
  },
]

export function ClubsPage() {
  const [sort, setSort] = useState<ClubSort>('name')
  const [creating, setCreating] = useState(false)
  const clubs = useClubs(sort)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clubes"
        description="Crie clubes e acompanhe o caixa, o valor do elenco e o patrimônio."
        actions={<Button onClick={() => setCreating(true)}>Novo clube</Button>}
      />
      <div className="space-y-3">
        <SortSelect
          value={sort}
          options={CLUB_SORTS}
          labels={CLUB_SORT_LABELS}
          onChange={setSort}
        />
        <DataTable
          caption="Clubes"
          columns={columns}
          rows={clubs.data}
          rowKey={(club) => club.id}
          isLoading={clubs.isPending}
          isRefreshing={clubs.isFetching}
          error={clubs.error}
          emptyMessage="Nenhum clube cadastrado."
          onRetry={() => void clubs.refetch()}
        />
      </div>
      {creating && <CreateClubDialog onClose={() => setCreating(false)} />}
    </div>
  )
}
