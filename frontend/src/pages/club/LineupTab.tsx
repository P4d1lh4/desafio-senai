import { useClub } from '../../api/clubs'
import { useLineup, useSaveLineup } from '../../api/league'
import type { Lineup, Player } from '../../api/types'
import { Alert } from '../../components/Alert'
import { ConditionBadge } from '../../components/ConditionBadge'
import { type Column, DataTable } from '../../components/DataTable'
import { Panel } from '../../components/Panel'
import { LoadingText } from '../../components/Spinner'
import { LineupForm } from './LineupForm'

const columns: Column<Player>[] = [
  { header: 'Posição', cell: (player) => player.position },
  {
    header: 'Nome',
    cell: (player) => (
      <span className="font-medium text-slate-900">{player.name}</span>
    ),
  },
  {
    header: 'Condição',
    cell: (player) => <ConditionBadge condition={player.condition} />,
  },
  { header: 'Overall', cell: (player) => player.overall, align: 'right' },
]

function LineupStatus({ lineup }: { lineup: Lineup }) {
  if (lineup.complete) {
    return (
      <Alert tone="success" title={`Formação ${lineup.formation}`}>
        Escalação completa: o clube pode jogar partidas.
      </Alert>
    )
  }
  return (
    <Alert tone="warning" title="O clube não pode jogar partidas.">
      {lineup.formation
        ? `A escalação ${lineup.formation} está incompleta. Escale os 5 titulares de novo para voltar a jogar.`
        : 'O clube ainda não tem escalação. Escolha a formação e os 5 titulares.'}
    </Alert>
  )
}

export function LineupTab({ clubId }: { clubId: number }) {
  const club = useClub(clubId)
  const lineup = useLineup(clubId)
  const saveLineup = useSaveLineup(clubId)

  function formContent() {
    if (lineup.error) {
      return (
        <p className="text-sm text-slate-500">
          Carregue a escalação atual para escolher os titulares.
        </p>
      )
    }
    if (!club.data || !lineup.data || club.isFetching || lineup.isFetching) {
      return <LoadingText>Carregando elenco e escalação...</LoadingText>
    }
    return (
      <LineupForm
        key={lineup.dataUpdatedAt}
        squad={club.data.players}
        lineup={lineup.data}
        saveLineup={saveLineup}
      />
    )
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Panel title="Escalação atual">
        <div className="space-y-4">
          {lineup.data && <LineupStatus lineup={lineup.data} />}
          <DataTable
            caption="Titulares"
            columns={columns}
            rows={lineup.data?.players}
            rowKey={(player) => player.id}
            isLoading={lineup.isPending}
            error={lineup.error}
            emptyMessage="Nenhum titular escalado."
            onRetry={() => void lineup.refetch()}
          />
        </div>
      </Panel>
      <Panel title="Escolher titulares">{formContent()}</Panel>
    </div>
  )
}
