import { z } from 'zod'
import { CONDITIONS, type PlayerListQuery, POSITIONS } from '../../api/types'
import { characterCount, collapseSpaces } from '../../validation'

export type PlayerFilterQuery = Omit<PlayerListQuery, 'sort' | 'page' | 'limit'>

const AGE_PATTERN = /^\d+$/
const VALUE_PATTERN = /^\d+(\.\d{1,2})?$/

function optionalInteger(min: number, max: number, message: string) {
  return z
    .string()
    .refine(
      (text) =>
        text === '' ||
        (AGE_PATTERN.test(text) && Number(text) >= min && Number(text) <= max),
      message,
    )
}

const optionalAge = optionalInteger(16, 45, 'Use uma idade de 16 a 45.')

const optionalValue = z
  .string()
  .refine(
    (text) => text === '' || (VALUE_PATTERN.test(text) && Number(text) <= 550),
    'Use um valor de 0 a 550, com até 2 casas decimais.',
  )

function present(text: string | undefined) {
  return text ? Number(text) : undefined
}

export const playerFiltersSchema = z
  .object({
    search: z
      .string()
      .transform(collapseSpaces)
      .refine(
        (text) =>
          text === '' ||
          (characterCount(text) >= 2 && characterCount(text) <= 100),
        'A busca deve ter de 2 a 100 caracteres.',
      ),
    position: z.enum(['', ...POSITIONS]),
    condition: z.enum(['', ...CONDITIONS]),
    bond: z.enum(['', 'free', 'signed']),
    club_id: z.string().optional(),
    min_age: optionalAge,
    max_age: optionalAge,
    min_value: optionalValue,
    max_value: optionalValue,
  })
  .transform((values): PlayerFilterQuery => ({
    search: values.search || undefined,
    position: values.position || undefined,
    condition: values.condition || undefined,
    free: values.bond === '' ? undefined : values.bond === 'free',
    club_id: present(values.club_id),
    min_age: present(values.min_age),
    max_age: present(values.max_age),
    min_value: values.min_value ? String(Number(values.min_value)) : undefined,
    max_value: values.max_value ? String(Number(values.max_value)) : undefined,
  }))

export type PlayerFilterValues = z.input<typeof playerFiltersSchema>

export const EMPTY_PLAYER_FILTERS: PlayerFilterValues = {
  search: '',
  position: '',
  condition: '',
  bond: '',
  club_id: '',
  min_age: '',
  max_age: '',
  min_value: '',
  max_value: '',
}
