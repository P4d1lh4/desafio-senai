import type { Formation, Player, Position } from '../../api/types'

type Sector = 'GOL' | 'DEF' | 'MEI' | 'ATA'
type LineSector = Exclude<Sector, 'GOL'>

export interface LineupSlot {
  label: string
  positions: readonly Position[]
}

const SECTORS: Record<Sector, { label: string; positions: Position[] }> = {
  GOL: { label: 'Goleiro', positions: ['GOL'] },
  DEF: { label: 'Defesa', positions: ['ZAG', 'LAT'] },
  MEI: { label: 'Meio', positions: ['MEI'] },
  ATA: { label: 'Ataque', positions: ['ATA'] },
}

const LINE_SECTORS: readonly LineSector[] = ['DEF', 'MEI', 'ATA']

const FORMATION_SECTORS: Record<Formation, Record<LineSector, number>> = {
  '3-1': { DEF: 3, MEI: 0, ATA: 1 },
  '2-2': { DEF: 2, MEI: 0, ATA: 2 },
  '2-1-1': { DEF: 2, MEI: 1, ATA: 1 },
  '1-2-1': { DEF: 1, MEI: 2, ATA: 1 },
}

function sectorSlots(sector: Sector, count: number): LineupSlot[] {
  const { label, positions } = SECTORS[sector]
  return Array.from({ length: count }, (_, index) => ({
    label: count > 1 ? `${label} ${index + 1}` : label,
    positions,
  }))
}

export function lineupSlots(formation: Formation): LineupSlot[] {
  const counts = FORMATION_SECTORS[formation]
  return [
    ...sectorSlots('GOL', 1),
    ...LINE_SECTORS.flatMap((sector) => sectorSlots(sector, counts[sector])),
  ]
}

export function fitsSlot(player: Player, slot: LineupSlot): boolean {
  return slot.positions.includes(player.position)
}

export function eligibleForSlot(
  squad: readonly Player[],
  slot: LineupSlot,
): Player[] {
  return squad.filter(
    (player) => fitsSlot(player, slot) && player.condition !== 'DOENTE',
  )
}

export function assignToSlots(
  slots: readonly LineupSlot[],
  players: readonly Player[],
): string[] {
  const used = new Set<number>()
  return slots.map((slot) => {
    const player = players.find(
      (candidate) => !used.has(candidate.id) && fitsSlot(candidate, slot),
    )
    if (!player) {
      return ''
    }
    used.add(player.id)
    return String(player.id)
  })
}
