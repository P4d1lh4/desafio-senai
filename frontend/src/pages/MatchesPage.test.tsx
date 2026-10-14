import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../api/clubs'
import { leagueApi } from '../api/league'
import type { Match, MatchSummary } from '../api/types'
import { makeClub } from '../test/fixtures'
import { renderWithProviders } from '../test/renderWithProviders'
import { MatchesPage } from './MatchesPage'

const played: Match = {
  id: 1,
  played_at: '2026-11-12T15:00:00-03:00',
  home: { club_id: 1, club_name: 'Águias FC', formation: '2-1-1', goals: 1 },
  away: { club_id: 2, club_name: 'Delta FC', formation: '2-1-1', goals: 2 },
  result: 'VISITANTE',
  duels: [
    {
      order: 1,
      attacking_club_id: 1,
      attacker: {
        player_id: 34,
        player_name: 'Otto Rangel',
        position: 'ATA',
        condition: 'APTO',
        attribute: 'shooting',
        value: 75,
      },
      defender: {
        player_id: 40,
        player_name: 'Ivo Teles',
        position: 'GOL',
        condition: 'APTO',
        attribute: 'defending',
        value: 72,
      },
      goal: true,
    },
    {
      order: 6,
      attacking_club_id: 2,
      attacker: {
        player_id: 42,
        player_name: 'Lino Matos',
        position: 'LAT',
        condition: 'APTO',
        attribute: 'dribbling',
        value: 79,
      },
      defender: {
        player_id: 31,
        player_name: 'Davi Lins',
        position: 'LAT',
        condition: 'MAL_CONDICIONADO',
        attribute: 'defending',
        value: 56,
      },
      goal: true,
    },
  ],
}

const history: MatchSummary[] = [
  {
    id: 2,
    played_at: '2026-11-13T09:30:00-03:00',
    home: { club_id: 2, club_name: 'Delta FC', formation: '2-2', goals: 0 },
    away: { club_id: 1, club_name: 'Águias FC', formation: '2-1-1', goals: 3 },
    result: 'VISITANTE',
  },
  {
    id: 1,
    played_at: played.played_at,
    home: played.home,
    away: played.away,
    result: played.result,
  },
]

beforeEach(() => {
  vi.spyOn(clubsApi, 'list').mockResolvedValue([
    makeClub({ id: 1, name: 'Águias FC', acronym: 'AGU' }),
    makeClub({ id: 2, name: 'Delta FC', acronym: 'DEL' }),
  ])
})

async function chooseClubs() {
  await screen.findAllByRole('option', { name: 'DEL · Delta FC' })
  fireEvent.change(screen.getByLabelText('Mandante'), {
    target: { value: '1' },
  })
  fireEvent.change(screen.getByLabelText('Visitante'), {
    target: { value: '2' },
  })
}

describe('MatchesPage', () => {
  it('sends a single request when "Jogar partida" is clicked twice', async () => {
    vi.spyOn(leagueApi, 'matches').mockResolvedValue([])
    const playMatch = vi
      .spyOn(leagueApi, 'playMatch')
      .mockReturnValue(new Promise<Match>(() => undefined))
    renderWithProviders(<MatchesPage />)
    await chooseClubs()
    const button = screen.getByRole('button', { name: 'Jogar partida' })

    act(() => {
      fireEvent.click(button)
      fireEvent.click(button)
    })

    await waitFor(() => expect(button).toBeDisabled())
    expect(playMatch).toHaveBeenCalledTimes(1)
    expect(playMatch).toHaveBeenCalledWith({
      home_club_id: 1,
      away_club_id: 2,
    })
  })

  it('shows the score and the duels returned by the API', async () => {
    vi.spyOn(leagueApi, 'matches').mockResolvedValue([])
    vi.spyOn(leagueApi, 'playMatch').mockResolvedValue(played)
    renderWithProviders(<MatchesPage />)
    await chooseClubs()

    fireEvent.click(screen.getByRole('button', { name: 'Jogar partida' }))

    expect(await screen.findByText('1 × 2')).toBeInTheDocument()
    const duels = within(
      screen.getByRole('table', { name: 'Duelos da partida' }),
    )
    const rows = duels.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Otto Rangel')
    expect(rows[0]).toHaveTextContent('Finalização 75')
    expect(rows[0]).toHaveTextContent('Ivo Teles')
    expect(rows[0]).toHaveTextContent('Defesa 72')
    expect(rows[0]).toHaveTextContent('Gol')
    expect(rows[1]).toHaveTextContent('Drible 79')
    expect(rows[1]).toHaveTextContent('Mal condicionado')
    expect(rows[1]).toHaveTextContent('Defesa 56')
  })

  it('shows the API message when a club cannot play', async () => {
    vi.spyOn(leagueApi, 'matches').mockResolvedValue([])
    vi.spyOn(leagueApi, 'playMatch').mockRejectedValue(
      new Error('O Delta FC não tem a escalação completa.'),
    )
    renderWithProviders(<MatchesPage />)
    await chooseClubs()

    fireEvent.click(screen.getByRole('button', { name: 'Jogar partida' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O Delta FC não tem a escalação completa.',
    )
  })

  it('shows the API message when the clubs cannot be loaded', async () => {
    vi.spyOn(clubsApi, 'list').mockRejectedValue(
      new Error('Não foi possível conectar à API.'),
    )
    vi.spyOn(leagueApi, 'matches').mockResolvedValue([])
    renderWithProviders(<MatchesPage />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar os clubes.')
    expect(alert).toHaveTextContent('Não foi possível conectar à API.')
  })

  it('lists the match history in API order, filters by club and opens the duels', async () => {
    const matches = vi.spyOn(leagueApi, 'matches').mockResolvedValue(history)
    const match = vi.spyOn(leagueApi, 'match').mockResolvedValue(played)
    renderWithProviders(<MatchesPage />)

    const table = within(
      await screen.findByRole('table', { name: 'Histórico de partidas' }),
    )
    await table.findByText('0 × 3')
    const rows = table.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('13/11/2026 09:30')
    expect(rows[1]).toHaveTextContent('12/11/2026 15:00')

    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Ver duelos' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(await dialog.findByText('Otto Rangel')).toBeInTheDocument()
    expect(match).toHaveBeenCalledWith(1)
    fireEvent.click(dialog.getByRole('button', { name: 'Fechar' }))

    fireEvent.change(screen.getByLabelText('Filtrar por clube'), {
      target: { value: '2' },
    })
    await waitFor(() => expect(matches).toHaveBeenLastCalledWith(2))
  })
})
