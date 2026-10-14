import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { usePlayMatch } from '../../api/league'
import type { Club, MatchInput } from '../../api/types'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { FormField, SelectInput } from '../../components/FormField'
import { requiredId } from '../../validation'
import { MatchResult } from './MatchResult'

const playMatchSchema = z.object({
  home_club_id: requiredId('Escolha o mandante.'),
  away_club_id: requiredId('Escolha o visitante.'),
})

const SIDES = [
  { name: 'home_club_id', label: 'Mandante' },
  { name: 'away_club_id', label: 'Visitante' },
] as const

export function PlayMatchForm({
  clubs,
}: {
  clubs: readonly Club[] | undefined
}) {
  const playMatch = usePlayMatch()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof playMatchSchema>, unknown, MatchInput>({
    resolver: zodResolver(playMatchSchema),
  })

  return (
    <div className="space-y-4">
      <form
        noValidate
        onSubmit={handleSubmit(playMatch.submit)}
        className="flex flex-wrap items-start gap-4"
      >
        {SIDES.map((side) => (
          <FormField
            key={side.name}
            label={side.label}
            error={errors[side.name]?.message}
            className="w-full sm:w-64"
          >
            <SelectInput {...register(side.name)}>
              <option value="">Escolha o clube</option>
              {clubs?.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.acronym} · {club.name}
                </option>
              ))}
            </SelectInput>
          </FormField>
        ))}
        <Button
          type="submit"
          pending={playMatch.isPending}
          className="w-full sm:mt-6 sm:w-auto"
        >
          Jogar partida
        </Button>
      </form>
      {playMatch.error && <Alert tone="error">{playMatch.error.message}</Alert>}
      {playMatch.data && (
        <>
          <Alert tone="success">
            Partida registrada no histórico e na classificação.
          </Alert>
          <MatchResult match={playMatch.data} />
        </>
      )}
    </div>
  )
}
