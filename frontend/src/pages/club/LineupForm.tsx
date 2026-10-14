import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useSaveLineup } from '../../api/league'
import {
  type Formation,
  FORMATIONS,
  type Lineup,
  type LineupInput,
  type Player,
} from '../../api/types'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { FormField, SelectInput } from '../../components/FormField'
import { CONDITION_LABELS } from '../../labels'
import { requiredChoice, requiredId } from '../../validation'
import { assignToSlots, eligibleForSlot, lineupSlots } from './lineupSlots'

const lineupSchema = z.object({
  formation: requiredChoice(FORMATIONS, 'Escolha a formação.'),
  player_ids: z.array(requiredId('Escolha o titular desta vaga.')),
})

const EMPTY_SLOTS = ['', '', '', '', '']

interface LineupFormProps {
  clubId: number
  squad: readonly Player[]
  lineup: Lineup
}

function isFormation(value: string | undefined): value is Formation {
  return FORMATIONS.some((formation) => formation === value)
}

function optionLabel(player: Player) {
  const condition =
    player.condition === 'APTO'
      ? ''
      : ` · ${CONDITION_LABELS[player.condition].toLowerCase()}`
  return `${player.name} · ${player.position} · overall ${player.overall}${condition}`
}

export function LineupForm({ clubId, squad, lineup }: LineupFormProps) {
  const saveLineup = useSaveLineup(clubId)
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof lineupSchema>, unknown, LineupInput>({
    resolver: zodResolver(lineupSchema),
    defaultValues: {
      formation: lineup.formation ?? undefined,
      player_ids: lineup.formation
        ? assignToSlots(lineupSlots(lineup.formation), lineup.players)
        : EMPTY_SLOTS,
    },
  })
  const formation = useWatch({ control, name: 'formation' })
  const selectedIds = useWatch({ control, name: 'player_ids' })
  const slots = isFormation(formation) ? lineupSlots(formation) : []

  function changeFormation(next: string) {
    if (!isFormation(next)) {
      return
    }
    const chosen = getValues('player_ids').flatMap((id) =>
      squad.filter((player) => String(player.id) === id),
    )
    assignToSlots(lineupSlots(next), chosen).forEach((id, index) =>
      setValue(`player_ids.${index}`, id),
    )
  }

  function optionsFor(index: number) {
    const takenElsewhere = selectedIds.filter((_, other) => other !== index)
    return eligibleForSlot(squad, slots[index]).filter(
      (player) => !takenElsewhere.includes(String(player.id)),
    )
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(saveLineup.submit)}
      className="space-y-4"
    >
      <FormField label="Formação" error={errors.formation?.message}>
        <SelectInput
          {...register('formation', {
            onChange: (event) => changeFormation(event.target.value),
          })}
        >
          <option value="">Escolha a formação</option>
          {FORMATIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </SelectInput>
      </FormField>
      {slots.length === 0 ? (
        <p className="text-sm text-slate-500">
          Escolha a formação para ver as 5 vagas: 1 goleiro e 4 jogadores de
          linha.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {slots.map((slot, index) => (
            <FormField
              key={slot.label}
              label={slot.label}
              hint={slot.positions.join(' ou ')}
              error={errors.player_ids?.[index]?.message}
            >
              <Controller
                control={control}
                name={`player_ids.${index}`}
                render={({ field }) => (
                  <SelectInput {...field}>
                    <option value="">Escolha o titular</option>
                    {optionsFor(index).map((player) => (
                      <option key={player.id} value={player.id}>
                        {optionLabel(player)}
                      </option>
                    ))}
                  </SelectInput>
                )}
              />
            </FormField>
          ))}
        </div>
      )}
      {saveLineup.error && (
        <Alert tone="error">{saveLineup.error.message}</Alert>
      )}
      {saveLineup.isSuccess && <Alert tone="success">Escalação salva.</Alert>}
      <div className="flex justify-end">
        <Button type="submit" pending={saveLineup.isPending}>
          Salvar escalação
        </Button>
      </div>
    </form>
  )
}
