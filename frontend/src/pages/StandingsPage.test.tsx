import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { leagueApi } from '../api/league'
import type { Standing } from '../api/types'
import { renderWithProviders } from '../test/renderWithProviders'
import { StandingsPage } from './StandingsPage'

const standings: Standing[] = [
  {
    position: 1,
    club_id: 2,
    club_name: 'Delta FC',
    played: 1,
    wins: 1,
    draws: 0,
    losses: 0,
    goals_for: 2,
    goals_against: 1,
    goal_difference: 1,
    points: 3,
  },
  {
    position: 2,
    club_id: 3,
    club_name: 'Gama SC',
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goals_for: 0,
    goals_against: 0,
    goal_difference: 0,
    points: 0,
  },
  {
    position: 3,
    club_id: 1,
    club_name: 'Águias FC',
    played: 1,
    wins: 0,
    draws: 0,
    losses: 1,
    goals_for: 1,
    goals_against: 2,
    goal_difference: -1,
    points: 0,
  },
]

function rowCells() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from(row.querySelectorAll('td'), (cell) => cell.textContent),
    )
}

describe('StandingsPage', () => {
  it('shows every column in the order the API returns', async () => {
    vi.spyOn(leagueApi, 'standings').mockResolvedValue(standings)

    renderWithProviders(<StandingsPage />)

    await screen.findByText('Delta FC')
    expect(rowCells()).toEqual([
      ['1º', 'Delta FC', '1', '1', '0', '0', '2', '1', '+1', '3'],
      ['2º', 'Gama SC', '0', '0', '0', '0', '0', '0', '0', '0'],
      ['3º', 'Águias FC', '1', '0', '0', '1', '1', '2', '-1', '0'],
    ])
  })

  it('shows the empty state when there are no clubs', async () => {
    vi.spyOn(leagueApi, 'standings').mockResolvedValue([])

    renderWithProviders(<StandingsPage />)

    expect(
      await screen.findByText('Nenhum clube cadastrado.'),
    ).toBeInTheDocument()
  })
})
