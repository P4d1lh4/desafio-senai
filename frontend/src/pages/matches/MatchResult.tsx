import type { Duel, DuelPlayer, Match } from '../../api/types'
import { cx } from '../../classNames'
import { ConditionBadge } from '../../components/ConditionBadge'
import { type Column, DataTable } from '../../components/DataTable'
import { formatDateTime } from '../../format'
import { DUEL_ATTRIBUTE_LABELS, MATCH_RESULT_LABELS } from '../../labels'

function DuelPlayerCell({ player }: { player: DuelPlayer }) {
  return (
    <span className="flex items-center gap-2">
      <span className="font-medium text-slate-900">{player.player_name}</span>
      <span className="text-xs text-slate-500">{player.position}</span>
      <ConditionBadge condition={player.condition} />
    </span>
  )
}

function attributeValue(player: DuelPlayer) {
  return `${DUEL_ATTRIBUTE_LABELS[player.attribute]} ${player.value}`
}

function duelColumns(match: Match): Column<Duel>[] {
  const clubNames = new Map([
    [match.home.club_id, match.home.club_name],
    [match.away.club_id, match.away.club_name],
  ])
  return [
    { header: 'Duelo', cell: (duel) => duel.order, align: 'right' },
    {
      header: 'Ataca',
      cell: (duel) => clubNames.get(duel.attacking_club_id),
    },
    {
      header: 'Atacante',
      cell: (duel) => <DuelPlayerCell player={duel.attacker} />,
    },
    { header: 'Ataque', cell: (duel) => attributeValue(duel.attacker) },
    {
      header: 'Defensor',
      cell: (duel) => <DuelPlayerCell player={duel.defender} />,
    },
    { header: 'Defesa', cell: (duel) => attributeValue(duel.defender) },
    {
      header: 'Gol',
      cell: (duel) => (
        <span
          className={cx(
            'font-semibold',
            duel.goal ? 'text-emerald-700' : 'text-slate-400',
          )}
        >
          {duel.goal ? 'Gol' : 'Não'}
        </span>
      ),
    },
  ]
}

export function MatchResult({ match }: { match: Match }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-900 px-4 py-5 text-white">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 text-center">
          <div className="min-w-0">
            <p className="truncate font-semibold">{match.home.club_name}</p>
            <p className="text-xs text-slate-400">
              Mandante · {match.home.formation}
            </p>
          </div>
          <p className="text-3xl font-bold tracking-tight tabular-nums">
            {match.home.goals} × {match.away.goals}
          </p>
          <div className="min-w-0">
            <p className="truncate font-semibold">{match.away.club_name}</p>
            <p className="text-xs text-slate-400">
              Visitante · {match.away.formation}
            </p>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-slate-300">
          {MATCH_RESULT_LABELS[match.result]} ·{' '}
          {formatDateTime(match.played_at)}
        </p>
      </div>
      <DataTable
        caption="Duelos da partida"
        columns={duelColumns(match)}
        rows={match.duels}
        rowKey={(duel) => duel.order}
        isLoading={false}
        error={null}
        emptyMessage="A partida não tem duelos."
      />
    </div>
  )
}
