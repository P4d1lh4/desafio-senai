import { useStandings } from '../api/league'
import type { Standing } from '../api/types'
import { type Column, DataTable } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { formatSignedNumber } from '../format'

const columns: Column<Standing>[] = [
  {
    header: 'Posição',
    cell: (standing) => `${standing.position}º`,
    align: 'right',
  },
  {
    header: 'Clube',
    cell: (standing) => (
      <span className="font-medium text-slate-900">{standing.club_name}</span>
    ),
  },
  { header: 'Jogos', cell: (standing) => standing.played, align: 'right' },
  { header: 'Vitórias', cell: (standing) => standing.wins, align: 'right' },
  { header: 'Empates', cell: (standing) => standing.draws, align: 'right' },
  { header: 'Derrotas', cell: (standing) => standing.losses, align: 'right' },
  {
    header: 'Gols marcados',
    cell: (standing) => standing.goals_for,
    align: 'right',
  },
  {
    header: 'Gols sofridos',
    cell: (standing) => standing.goals_against,
    align: 'right',
  },
  {
    header: 'Saldo',
    cell: (standing) => formatSignedNumber(standing.goal_difference),
    align: 'right',
  },
  {
    header: 'Pontos',
    cell: (standing) => (
      <span className="font-semibold text-slate-900">{standing.points}</span>
    ),
    align: 'right',
  },
]

export function StandingsPage() {
  const standings = useStandings()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classificação"
        description="Vitória vale 3 pontos e empate, 1. A ordem é a calculada pela API."
      />
      <DataTable
        caption="Classificação"
        columns={columns}
        rows={standings.data}
        rowKey={(standing) => standing.club_id}
        isLoading={standings.isPending}
        error={standings.error}
        emptyMessage="Nenhum clube cadastrado."
        onRetry={() => void standings.refetch()}
      />
    </div>
  )
}
