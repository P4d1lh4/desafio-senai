import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider, useForm } from 'react-hook-form'
import type { z } from 'zod'
import { useCreatePlayer } from '../../api/players'
import type { PlayerCreateInput } from '../../api/types'
import { FormDialog } from '../../components/FormDialog'
import { FormField, TextInput } from '../../components/FormField'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatMoney } from '../../format'
import { CONDITION_LABELS } from '../../labels'
import { PlayerBasicsFields } from './PlayerBasicsFields'
import { ATTRIBUTE_FIELDS, createPlayerSchema } from './playerSchemas'

export function CreatePlayerDialog({ onClose }: { onClose: () => void }) {
  const createPlayer = useCreatePlayer()
  const form = useForm<
    z.input<typeof createPlayerSchema>,
    unknown,
    PlayerCreateInput
  >({ resolver: zodResolver(createPlayerSchema) })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form

  if (createPlayer.data) {
    const player = createPlayer.data
    const bond = player.club_id === null ? 'livre' : 'contratado'
    const condition = CONDITION_LABELS[player.condition].toLowerCase()
    return (
      <SuccessDialog
        title="Novo jogador"
        message={`${player.name} foi cadastrado como ${bond} e ${condition}.`}
        details={[
          { label: 'Overall', value: player.overall },
          { label: 'Valor base', value: formatMoney(player.base_value) },
          {
            label: 'Valor de mercado',
            value: formatMoney(player.market_value),
          },
          { label: 'Posição', value: player.position },
        ]}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      title="Novo jogador"
      submitLabel="Cadastrar jogador"
      pending={createPlayer.isPending}
      error={createPlayer.error}
      onSubmit={handleSubmit(createPlayer.submit)}
      onClose={onClose}
    >
      <FormProvider {...form}>
        <PlayerBasicsFields />
      </FormProvider>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">
          Indicadores técnicos
        </legend>
        <p className="mt-1 text-xs text-slate-500">
          Cada um de 1 a 99. O overall e o valor base são calculados pela API.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {ATTRIBUTE_FIELDS.map((field) => (
            <FormField
              key={field.name}
              label={field.label}
              error={errors[field.name]?.message}
            >
              <TextInput
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                {...register(field.name, { valueAsNumber: true })}
              />
            </FormField>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  )
}
