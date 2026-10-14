import type { Club, Player, SquadPlayer } from '../api/types'

export function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: 2,
    name: 'Meia Lua',
    position: 'MEI',
    agility: 85,
    age: 25,
    condition: 'APTO',
    base_value: 40,
    market_value: 40,
    pace: 70,
    shooting: 68,
    passing: 82,
    dribbling: 79,
    defending: 55,
    physical: 64,
    potential: 86,
    overall: 75,
    club_id: null,
    ...overrides,
  }
}

export function makeSquadPlayer(
  overrides: Partial<SquadPlayer> = {},
): SquadPlayer {
  return {
    ...makePlayer({ club_id: 1 }),
    contract: {
      purchase_value: 37,
      loyalty_until: '2027-03-02T10:15:00-03:00',
      remaining_days: 120,
      penalty_rate: 10,
    },
    ...overrides,
  }
}

export function makeClub(overrides: Partial<Club> = {}): Club {
  return {
    id: 1,
    name: 'Águias FC',
    acronym: 'AGU',
    cash: 300,
    squad_value: 0,
    net_worth: 300,
    ...overrides,
  }
}
