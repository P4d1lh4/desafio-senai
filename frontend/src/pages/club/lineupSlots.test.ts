import { describe, expect, it } from 'vitest'
import { FORMATIONS } from '../../api/types'
import { makePlayer } from '../../test/fixtures'
import { assignToSlots, eligibleForSlot, lineupSlots } from './lineupSlots'

describe('lineupSlots', () => {
  it.each([
    ['3-1', ['GOL', 'ZAG|LAT', 'ZAG|LAT', 'ZAG|LAT', 'ATA']],
    ['2-2', ['GOL', 'ZAG|LAT', 'ZAG|LAT', 'ATA', 'ATA']],
    ['2-1-1', ['GOL', 'ZAG|LAT', 'ZAG|LAT', 'MEI', 'ATA']],
    ['1-2-1', ['GOL', 'ZAG|LAT', 'MEI', 'MEI', 'ATA']],
  ] as const)(
    'gives %s one goalkeeper and its 4 line slots',
    (formation, positions) => {
      expect(
        lineupSlots(formation).map((slot) => slot.positions.join('|')),
      ).toEqual(positions)
    },
  )

  it('always has 5 slots', () => {
    for (const formation of FORMATIONS) {
      expect(lineupSlots(formation)).toHaveLength(5)
    }
  })
})

describe('eligibleForSlot', () => {
  it('offers only squad players of the slot positions who are not DOENTE', () => {
    const [, defense] = lineupSlots('2-1-1')
    const squad = [
      makePlayer({ id: 1, position: 'ZAG' }),
      makePlayer({ id: 2, position: 'LAT', condition: 'MAL_CONDICIONADO' }),
      makePlayer({ id: 3, position: 'LAT', condition: 'DOENTE' }),
      makePlayer({ id: 4, position: 'MEI' }),
    ]

    expect(eligibleForSlot(squad, defense).map((player) => player.id)).toEqual([
      1, 2,
    ])
  })
})

describe('assignToSlots', () => {
  it('places the saved starters in the slots of their positions, leaving the missing ones empty', () => {
    const starters = [
      makePlayer({ id: 30, position: 'GOL' }),
      makePlayer({ id: 32, position: 'ZAG' }),
      makePlayer({ id: 34, position: 'ATA' }),
    ]

    expect(assignToSlots(lineupSlots('2-1-1'), starters)).toEqual([
      '30',
      '32',
      '',
      '',
      '34',
    ])
  })
})
