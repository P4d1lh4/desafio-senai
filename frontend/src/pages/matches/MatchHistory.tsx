import { useState } from 'react'
import { useMatch, useMatches } from '../../api/league'
import type { Club, MatchSummary } from '../../api/types'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { type Column, DataTable } from '../../components/DataTable'
import { FormField, SelectInput } from '../../components/FormField'
import { Modal } from '../../components/Modal'
import { Panel } from '../../components/Panel'
import { formatDateTime } from '../../format'
import { MATCH_RESULT_LABELS } from '../../labels'
import { MatchResult } from './MatchResult'

function MatchDetailDialog({
  matchId,
  onClose,
}: {
  matchId: number
  onClose: () => void
}) {
  const match = useMatch(matchId)

  return (
    <Modal title={`Partida ${matchId}`} size="lg" onClose={onClose}>
      {match.error && <Alert tone="error">{match.error.message}</Alert>}
      {match.isPending && (
        <p className="text-sm text-slate-500">Carregando os duelos...</p>
      )}
      {match.data && <MatchResult match={match.data} />}
    </Modal>
  )
}

export function MatchHistory({
  clubs,
}: {
  clubs: readonly Club[] | undefined
}) {
  const [clubId, setClubId] = useState<number | undefined>()
  const [openMatchId, setOpenMatchId] = useState<number | null>(null)
  const matches = useMatches(clubId)

  const columns: Column<MatchSummary>[] = [
    {
      header: 'Data e hora',
      cell: (match) => formatDateTime(match.played_at),
    },
    {
      header: 'Mandante',
      cell: (match) => (
        <span className="font-medium text-slate-900">
          {match.home.club_name}
        </span>
      ),
      align: 'right',
    },
    {
      header: 'Placar',
      cell: (match) => (
        <span className="font-semibold text-slate-900">
          {match.home.goals} × {match.away.goals}
        </span>
      ),
      align: 'center',
    },
    {
      header: 'Visitante',
      cell: (match) => (
        <span className="font-medium text-slate-900">
          {match.away.club_name}
        </span>
      ),
    },
    { header: 'Resultado', cell: (match) => MATCH_RESULT_LABELS[match.result] },
    {
      header: 'Duelos',
      cell: (match) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpenMatchId(match.id)}
        >
          Ver duelos
        </Button>
      ),
    },
  ]

  return (
    <Panel title="Histórico de partidas">
      <div className="space-y-3">
        <FormField label="Filtrar por clube" className="w-full sm:w-64">
          <SelectInput
            value={clubId ?? ''}
            onChange={(event) =>
              setClubId(
                event.target.value ? Number(event.target.value) : undefined,
              )
            }
          >
            <option value="">Todos os clubes</option>
            {clubs?.map((club) => (
              <option key={club.id} value={club.id}>
                {club.acronym} · {club.name}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <DataTable
          caption="Histórico de partidas"
          columns={columns}
          rows={matches.data}
          rowKey={(match) => match.id}
          isLoading={matches.isPending}
          isRefreshing={matches.isFetching}
          error={matches.error}
          emptyMessage="Nenhuma partida jogada."
          onRetry={() => void matches.refetch()}
        />
      </div>
      {openMatchId !== null && (
        <MatchDetailDialog
          matchId={openMatchId}
          onClose={() => setOpenMatchId(null)}
        />
      )}
    </Panel>
  )
}
