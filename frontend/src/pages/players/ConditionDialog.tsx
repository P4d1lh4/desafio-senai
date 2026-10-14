import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { useChangeCondition } from '../../api/players'
import { type Condition, CONDITIONS, type Player } from '../../api/types'
import { ConditionBadge } from '../../components/ConditionBadge'
import { FormDialog } from '../../components/FormDialog'
import { FormField, SelectInput } from '../../components/FormField'
import { SuccessDialog } from '../../components/SuccessDialog'
import { formatMoney } from '../../format'
import { CONDITION_LABELS } from '../../labels'
import { conditionSchema } from './playerSchemas'

interface ConditionDialogProps {
  player: Player
  onClose: () => void
}

export function ConditionDialog({ player, onClose }: ConditionDialogProps) {
  const changeCondition = useChangeCondition(player.id)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<
    z.input<ReturnType<typeof conditionSchema>>,
    unknown,
    { condition: Condition }
  >({
    resolver: zodResolver(conditionSchema(player.condition)),
    defaultValues: { condition: player.condition },
  })

  if (changeCondition.data) {
    const updated = changeCondition.data
    return (
      <SuccessDialog
        title="Condição física"
        message={`${updated.name} agora está ${CONDITION_LABELS[updated.condition].toLowerCase()}.`}
        details={[
          {
            label: 'Condição',
            value: <ConditionBadge condition={updated.condition} />,
          },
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
      title={`Condição de ${player.name}`}
      submitLabel="Alterar condição"
      pending={changeCondition.isPending}
      error={changeCondition.error}
      onSubmit={handleSubmit(({ condition }) =>
        changeCondition.submit(condition),
      )}
      onClose={onClose}
    >
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        Condição atual: <ConditionBadge condition={player.condition} />
      </p>
      <FormField label="Nova condição" error={errors.condition?.message}>
        <SelectInput {...register('condition')}>
          {CONDITIONS.map((condition) => (
            <option key={condition} value={condition}>
              {CONDITION_LABELS[condition]}
            </option>
          ))}
        </SelectInput>
      </FormField>
    </FormDialog>
  )
}
