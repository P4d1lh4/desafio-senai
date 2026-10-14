import { z } from 'zod'
import { CONDITIONS, type Player, POSITIONS } from '../../api/types'
import { toBrasiliaDateTime } from '../../format'
import { CONDITION_LABELS } from '../../labels'
import {
  integerInRange,
  requiredChoice,
  requiredId,
  requiredText,
} from '../../validation'

const playerName = requiredText({ subject: 'o nome', min: 3, max: 100 })
const position = requiredChoice(POSITIONS, 'Escolha a posição.')
const agility = integerInRange({ subject: 'a agilidade', min: 1, max: 100 })
const age = integerInRange({ subject: 'a idade', min: 16, max: 45 })

function attribute(subject: string) {
  return integerInRange({ subject, min: 1, max: 99 })
}

export const createPlayerSchema = z.object({
  name: playerName,
  position,
  agility,
  age,
  pace: attribute('a velocidade'),
  shooting: attribute('a finalização'),
  passing: attribute('o passe'),
  dribbling: attribute('o drible'),
  defending: attribute('a defesa'),
  physical: attribute('o físico'),
  potential: attribute('o potencial'),
})

export const ATTRIBUTE_FIELDS = [
  { name: 'pace', label: 'Velocidade' },
  { name: 'shooting', label: 'Finalização' },
  { name: 'passing', label: 'Passe' },
  { name: 'dribbling', label: 'Drible' },
  { name: 'defending', label: 'Defesa' },
  { name: 'physical', label: 'Físico' },
  { name: 'potential', label: 'Potencial' },
] as const satisfies readonly {
  name: keyof z.input<typeof createPlayerSchema>
  label: string
}[]

export function editPlayerSchema(player: Player) {
  return z.object({
    name: playerName,
    position: position.refine(
      (value) => player.club_id === null || value === player.position,
      'Jogador com clube não muda de posição.',
    ),
    agility,
    age: age.refine(
      (value) => value >= player.age,
      `A idade não pode ser menor que a atual (${player.age} anos).`,
    ),
  })
}

export function conditionSchema(current: Player['condition']) {
  return z.object({
    condition: requiredChoice(CONDITIONS, 'Escolha a condição.').refine(
      (value) => !(current === 'DOENTE' && value === 'APTO'),
      `De ${CONDITION_LABELS.DOENTE} o jogador passa primeiro a ${CONDITION_LABELS.MAL_CONDICIONADO}.`,
    ),
  })
}

const LOYALTY_MESSAGE = 'Informe a data e a hora do fim da fidelidade.'

export const buySchema = z.object({
  club_id: requiredId('Escolha o clube comprador.'),
  loyalty_until: z
    .string({ error: LOYALTY_MESSAGE })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, LOYALTY_MESSAGE)
    .transform(toBrasiliaDateTime),
})
