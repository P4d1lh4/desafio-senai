import { useState } from 'react'
import { useClub } from '../../api/clubs'
import type { SquadPlayer } from '../../api/types'
import { Button } from '../../components/Button'
import { ConditionBadge } from '../../components/ConditionBadge'
import { type Column, DataTable } from '../../components/DataTable'
import { formatDateTime, formatMoney, formatPercent } from '../../format'
import { SellPlayerDialog } from './SellPlayerDialog'

export function SquadTab({ clubId }: { clubId: number }) {
  const club = useClub(clubId)
  const [selling, setSelling] = useState<SquadPlayer | null>(null)

  const columns: Column<SquadPlayer>[] = [
    {
      header: 'Nome',
      cell: (player) => (
        <span className="font-medium text-slate-900">{player.name}</span>
      ),
    },
    { header: 'Posição', cell: (player) => player.position },
    { header: 'Overall', cell: (player) => player.overall, align: 'right' },
    {
      header: 'Condição',
      cell: (player) => <ConditionBadge condition={player.condition} />,
    },
    {
      header: 'Valor de mercado',
      cell: (player) => formatMoney(player.market_value),
      align: 'right',
    },
    {
      header: 'Fim da fidelidade',
      cell: (player) => formatDateTime(player.contract.loyalty_until),
    },
    {
      header: 'Dias restantes',
      cell: (player) => player.contract.remaining_days,
      align: 'right',
    },
    {
      header: 'Multa se vendido agora',
      cell: (player) => formatPercent(player.contract.penalty_rate),
      align: 'right',
    },
    {
      header: 'Ações',
      cell: (player) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setSelling(player)}
        >
          Vender
        </Button>
      ),
    },
  ]

  return (
    <>
      <DataTable
        caption="Elenco"
        columns={columns}
        rows={club.data?.players}
        rowKey={(player) => player.id}
        isLoading={club.isPending}
        error={club.error}
        emptyMessage="O elenco está vazio. Compre jogadores livres na tela de Jogadores."
        onRetry={() => void club.refetch()}
      />
      {selling && (
        <SellPlayerDialog player={selling} onClose={() => setSelling(null)} />
      )}
    </>
  )
}
