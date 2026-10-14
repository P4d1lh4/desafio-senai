import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { useClubs } from '../../api/clubs'
import { useBuyPlayer } from '../../api/market'
import type { Player, Purchase, PurchaseInput } from '../../api/types'
import { DetailList } from '../../components/DetailList'
import { FormDialog } from '../../components/FormDialog'
import { FormField, SelectInput, TextInput } from '../../components/FormField'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatDateTime, formatMoney } from '../../format'
import { buySchema } from './playerSchemas'

interface BuyPlayerDialogProps {
  player: Player
  onClose: () => void
}

function purchaseDetails(purchase: Purchase) {
  return [
    { label: 'Valor', value: formatMoney(purchase.value) },
    { label: 'Taxa', value: formatMoney(purchase.fee) },
    {
      label: 'Custo total (valor + taxa)',
      value: formatMoney(purchase.value + purchase.fee),
    },
    {
      label: 'Fim da fidelidade',
      value: formatDateTime(purchase.contract.loyalty_until),
    },
    { label: 'Novo caixa', value: formatMoney(purchase.club_cash) },
  ]
}

export function BuyPlayerDialog({ player, onClose }: BuyPlayerDialogProps) {
  const clubs = useClubs()
  const buyPlayer = useBuyPlayer(player.id)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof buySchema>, unknown, PurchaseInput>({
    resolver: zodResolver(buySchema),
  })

  if (buyPlayer.data) {
    const purchase = buyPlayer.data
    const buyer = clubs.data?.find((club) => club.id === purchase.club_id)
    return (
      <SuccessDialog
        title="Compra concluída"
        message={`${purchase.player_name} agora joga no ${buyer?.name ?? 'clube comprador'}.`}
        details={purchaseDetails(purchase)}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      title={`Comprar ${player.name}`}
      submitLabel="Confirmar compra"
      pending={buyPlayer.isPending}
      error={buyPlayer.error}
      onSubmit={handleSubmit(buyPlayer.submit)}
      onClose={onClose}
    >
      <DetailList
        items={[
          { label: 'Posição', value: player.position },
          { label: 'Overall', value: player.overall },
          {
            label: 'Valor de mercado',
            value: formatMoney(player.market_value),
          },
        ]}
      />
      <FormField
        label="Clube comprador"
        error={errors.club_id?.message ?? clubs.error?.message}
      >
        <SelectInput disabled={!clubs.data} {...register('club_id')}>
          <option value="">
            {clubs.isPending ? 'Carregando clubes...' : 'Escolha o clube'}
          </option>
          {clubs.data?.map((club) => (
            <option key={club.id} value={club.id}>
              {club.acronym} · {club.name} (caixa {formatMoney(club.cash)})
            </option>
          ))}
        </SelectInput>
      </FormField>
      <FormField
        label="Fim da fidelidade"
        error={errors.loyalty_until?.message}
        hint="Data e hora no horário de Brasília."
      >
        <TextInput type="datetime-local" {...register('loyalty_until')} />
      </FormField>
    </FormDialog>
  )
}
