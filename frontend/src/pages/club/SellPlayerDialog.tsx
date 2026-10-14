import { useSellPlayer } from '../../api/market'
import type { Sale, SquadPlayer } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DetailList } from '../../components/DetailList'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatMoney, formatPercent } from '../../format'
import { CONTRACT_STATUS_LABELS } from '../../labels'

interface SellPlayerDialogProps {
  player: SquadPlayer
  onClose: () => void
}

function saleDetails(sale: Sale) {
  return [
    { label: 'Valor de compra', value: formatMoney(sale.purchase_value) },
    { label: 'Valor de venda', value: formatMoney(sale.value) },
    { label: 'Dias restantes', value: sale.remaining_days },
    {
      label: `Multa (${formatPercent(sale.penalty_rate)})`,
      value: formatMoney(sale.penalty),
    },
    { label: 'Lucro', value: formatMoney(sale.profit) },
    { label: 'Comissão', value: formatMoney(sale.fee) },
    { label: 'Crédito no caixa', value: formatMoney(sale.cash_change) },
    { label: 'Novo caixa', value: formatMoney(sale.club_cash) },
  ]
}

export function SellPlayerDialog({ player, onClose }: SellPlayerDialogProps) {
  const sellPlayer = useSellPlayer(player.id)

  if (sellPlayer.data) {
    const sale = sellPlayer.data
    return (
      <SuccessDialog
        title="Venda concluída"
        message={`${sale.player_name} foi vendido e voltou a ficar livre. Contrato ${CONTRACT_STATUS_LABELS[sale.contract_status].toLowerCase()}.`}
        details={saleDetails(sale)}
        onClose={onClose}
      />
    )
  }

  return (
    <ConfirmDialog
      title={`Vender ${player.name}`}
      confirmLabel="Confirmar venda"
      pending={sellPlayer.isPending}
      error={sellPlayer.error}
      onConfirm={() => sellPlayer.submit()}
      onClose={onClose}
    >
      <p>
        O clube recebe o valor de mercado do momento, menos a multa por
        fidelidade e a comissão sobre o lucro, calculadas pela API na hora da
        venda.
      </p>
      <DetailList
        items={[
          {
            label: 'Valor de mercado',
            value: formatMoney(player.market_value),
          },
          { label: 'Dias restantes', value: player.contract.remaining_days },
          {
            label: 'Multa se vendido agora',
            value: formatPercent(player.contract.penalty_rate),
          },
        ]}
      />
    </ConfirmDialog>
  )
}
