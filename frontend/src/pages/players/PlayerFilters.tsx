import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { CONDITIONS, type Club, POSITIONS } from '../../api/types'
import { Button } from '../../components/Button'
import { FormField, SelectInput, TextInput } from '../../components/FormField'
import { CONDITION_LABELS, POSITION_LABELS } from '../../labels'
import {
  EMPTY_PLAYER_FILTERS,
  type PlayerFilterQuery,
  type PlayerFilterValues,
  playerFiltersSchema,
} from './playerFilterSchema'

interface PlayerFiltersProps {
  clubs: readonly Club[] | undefined
  onApply: (filters: PlayerFilterQuery) => void
}

export function PlayerFilters({ clubs, onApply }: PlayerFiltersProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<PlayerFilterValues, unknown, PlayerFilterQuery>({
    resolver: zodResolver(playerFiltersSchema),
    defaultValues: EMPTY_PLAYER_FILTERS,
  })
  const [bond, clubId] = useWatch({ control, name: ['bond', 'club_id'] })
  const freeOnly = bond === 'free'

  function clearFilters() {
    reset(EMPTY_PLAYER_FILTERS)
    onApply({})
  }

  return (
    <form
      noValidate
      role="search"
      aria-label="Filtros de jogadores"
      onSubmit={handleSubmit(onApply)}
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        <FormField
          label="Buscar pelo nome"
          error={errors.search?.message}
          className="col-span-2"
        >
          <TextInput
            type="search"
            placeholder="Ex.: Meia Lua"
            {...register('search')}
          />
        </FormField>
        <FormField label="Posição">
          <SelectInput {...register('position')}>
            <option value="">Todas</option>
            {POSITIONS.map((position) => (
              <option key={position} value={position}>
                {position} · {POSITION_LABELS[position]}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <FormField label="Condição">
          <SelectInput {...register('condition')}>
            <option value="">Todas</option>
            {CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {CONDITION_LABELS[condition]}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <FormField
          label="Vínculo"
          hint={clubId ? 'Limpe o clube para ver só livres.' : undefined}
        >
          <SelectInput {...register('bond')}>
            <option value="">Todos</option>
            <option value="free" disabled={Boolean(clubId)}>
              Só livres
            </option>
            <option value="signed">Só com clube</option>
          </SelectInput>
        </FormField>
        <FormField
          label="Clube"
          hint={
            freeOnly ? '“Só livres” não se combina com o clube.' : undefined
          }
        >
          <SelectInput disabled={freeOnly} {...register('club_id')}>
            <option value="">Todos</option>
            {clubs?.map((club) => (
              <option key={club.id} value={club.id}>
                {club.acronym} · {club.name}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <FormField label="Idade mínima" error={errors.min_age?.message}>
          <TextInput
            type="number"
            inputMode="numeric"
            min={16}
            max={45}
            {...register('min_age')}
          />
        </FormField>
        <FormField label="Idade máxima" error={errors.max_age?.message}>
          <TextInput
            type="number"
            inputMode="numeric"
            min={16}
            max={45}
            {...register('max_age')}
          />
        </FormField>
        <FormField label="Valor mínimo" error={errors.min_value?.message}>
          <TextInput
            type="number"
            inputMode="decimal"
            min={0}
            max={550}
            step={0.01}
            {...register('min_value')}
          />
        </FormField>
        <FormField label="Valor máximo" error={errors.max_value?.message}>
          <TextInput
            type="number"
            inputMode="decimal"
            min={0}
            max={550}
            step={0.01}
            {...register('max_value')}
          />
        </FormField>
        <div className="col-span-2 flex flex-wrap items-end justify-end gap-2">
          <Button variant="secondary" onClick={clearFilters}>
            Limpar filtros
          </Button>
          <Button type="submit">Filtrar</Button>
        </div>
      </div>
    </form>
  )
}
