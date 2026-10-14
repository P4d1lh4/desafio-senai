import { useFormContext } from 'react-hook-form'
import type { Position } from '../../api/types'
import { FormField, SelectInput, TextInput } from '../../components/FormField'
import { PositionOptions } from '../../components/SelectOptions'

interface PlayerBasicsValues {
  name: string
  position: Position
  agility: number
  age: number
}

export function PlayerBasicsFields({
  positionHint,
}: {
  positionHint?: string
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<PlayerBasicsValues>()

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <FormField
        label="Nome"
        error={errors.name?.message}
        hint="3 a 100 caracteres"
        className="sm:col-span-3"
      >
        <TextInput autoComplete="off" {...register('name')} />
      </FormField>
      <FormField
        label="Posição"
        error={errors.position?.message}
        hint={positionHint}
      >
        <SelectInput {...register('position')}>
          <PositionOptions placeholder="Escolha" />
        </SelectInput>
      </FormField>
      <FormField
        label="Agilidade"
        error={errors.agility?.message}
        hint="1 a 100"
      >
        <TextInput
          type="number"
          inputMode="numeric"
          min={1}
          max={100}
          {...register('agility', { valueAsNumber: true })}
        />
      </FormField>
      <FormField label="Idade" error={errors.age?.message} hint="16 a 45 anos">
        <TextInput
          type="number"
          inputMode="numeric"
          min={16}
          max={45}
          {...register('age', { valueAsNumber: true })}
        />
      </FormField>
    </div>
  )
}
