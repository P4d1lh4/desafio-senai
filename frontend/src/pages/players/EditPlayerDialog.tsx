import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider, useForm } from 'react-hook-form'
import type { z } from 'zod'
import { useUpdatePlayer } from '../../api/players'
import type { Player, PlayerUpdateInput } from '../../api/types'
import { FormDialog } from '../../components/FormDialog'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatMoney } from '../../format'
import { PlayerBasicsFields } from './PlayerBasicsFields'
import { editPlayerSchema } from './playerSchemas'

interface EditPlayerDialogProps {
  player: Player
  onClose: () => void
}

export function EditPlayerDialog({ player, onClose }: EditPlayerDialogProps) {
  const updatePlayer = useUpdatePlayer(player.id)
  const form = useForm<
    z.input<ReturnType<typeof editPlayerSchema>>,
    unknown,
    PlayerUpdateInput
  >({
    resolver: zodResolver(editPlayerSchema(player)),
    defaultValues: {
      name: player.name,
      position: player.position,
      agility: player.agility,
      age: player.age,
    },
  })

  if (updatePlayer.data) {
    const updated = updatePlayer.data
    return (
      <SuccessDialog
        title="Editar jogador"
        message={`Os dados de ${updated.name} foram atualizados.`}
        details={[
          { label: 'Posição', value: updated.position },
          { label: 'Agilidade', value: updated.agility },
          { label: 'Idade', value: updated.age },
          { label: 'Overall', value: updated.overall },
          {
            label: 'Valor de mercado',
            value: formatMoney(updated.market_value),
          },
        ]}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      title={`Editar ${player.name}`}
      submitLabel="Salvar alterações"
      pending={updatePlayer.isPending}
      error={updatePlayer.error}
      onSubmit={form.handleSubmit(updatePlayer.submit)}
      onClose={onClose}
    >
      <FormProvider {...form}>
        <PlayerBasicsFields
          positionHint={
            player.club_id === null
              ? undefined
              : 'Jogador com clube não muda de posição.'
          }
        />
      </FormProvider>
    </FormDialog>
  )
}
