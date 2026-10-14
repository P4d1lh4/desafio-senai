import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../../api/clubs'
import { leagueApi } from '../../api/league'
import type { ClubDetail, Lineup } from '../../api/types'
import { makeClub, makePlayer, makeSquadPlayer } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { LineupTab } from './LineupTab'

const squadPlayers = [
  makeSquadPlayer({ id: 30, name: 'Rui Prado', position: 'GOL' }),
  makeSquadPlayer({ id: 32, name: 'Téo Brandão', position: 'ZAG' }),
  makeSquadPlayer({
    id: 31,
    name: 'Davi Lins',
    position: 'LAT',
    condition: 'MAL_CONDICIONADO',
  }),
  makeSquadPlayer({
    id: 35,
    name: 'Caio Leme',
    position: 'LAT',
    condition: 'DOENTE',
  }),
  makeSquadPlayer({ id: 33, name: 'Lauro Neves', position: 'MEI' }),
  makeSquadPlayer({ id: 34, name: 'Otto Rangel', position: 'ATA' }),
]

const club: ClubDetail = { ...makeClub(), players: squadPlayers }

const noLineup: Lineup = {
  club_id: 1,
  formation: null,
  complete: false,
  players: [],
}

function slot(label: string) {
  return screen.getByLabelText(label)
}

function optionNames(select: HTMLElement) {
  return within(select)
    .getAllByRole('option')
    .map((option) => option.textContent)
}

describe('LineupTab', () => {
  it('warns that a club without a complete lineup cannot play', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)
    vi.spyOn(leagueApi, 'lineup').mockResolvedValue({
      club_id: 1,
      formation: '2-1-1',
      complete: false,
      players: squadPlayers.slice(0, 4),
    })

    renderWithProviders(<LineupTab clubId={1} />)

    expect(
      await screen.findByText('O clube não pode jogar partidas.'),
    ).toBeInTheDocument()
  })

  it('offers each slot only squad players of its positions who are not DOENTE', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)
    vi.spyOn(leagueApi, 'lineup').mockResolvedValue(noLineup)
    renderWithProviders(<LineupTab clubId={1} />)

    fireEvent.change(await screen.findByLabelText('Formação'), {
      target: { value: '2-1-1' },
    })

    expect(optionNames(slot('Goleiro'))).toEqual([
      'Escolha o titular',
      'Rui Prado · GOL · overall 75',
    ])
    expect(optionNames(slot('Defesa 1'))).toEqual([
      'Escolha o titular',
      'Téo Brandão · ZAG · overall 75',
      'Davi Lins · LAT · overall 75 · mal condicionado',
    ])
  })

  it('saves the formation with the 5 starters and shows the lineup the API returns', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)
    vi.spyOn(leagueApi, 'lineup').mockResolvedValue(noLineup)
    const saved: Lineup = {
      club_id: 1,
      formation: '2-1-1',
      complete: true,
      players: [30, 32, 31, 33, 34].map((id) =>
        makePlayer(squadPlayers.find((player) => player.id === id)),
      ),
    }
    const saveLineup = vi
      .spyOn(leagueApi, 'saveLineup')
      .mockResolvedValue(saved)
    renderWithProviders(<LineupTab clubId={1} />)

    fireEvent.change(await screen.findByLabelText('Formação'), {
      target: { value: '2-1-1' },
    })
    const choices: [string, string][] = [
      ['Goleiro', '30'],
      ['Defesa 1', '32'],
      ['Defesa 2', '31'],
      ['Meio', '33'],
      ['Ataque', '34'],
    ]
    for (const [label, id] of choices) {
      fireEvent.change(slot(label), { target: { value: id } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Salvar escalação' }))

    expect(await screen.findByText('Escalação salva.')).toBeInTheDocument()
    expect(saveLineup).toHaveBeenCalledWith(1, {
      formation: '2-1-1',
      player_ids: [30, 32, 31, 33, 34],
    })
    await waitFor(() =>
      expect(
        screen.getByText('Escalação completa: o clube pode jogar partidas.'),
      ).toBeInTheDocument(),
    )
  })

  it('asks for the formation and every slot before sending', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)
    vi.spyOn(leagueApi, 'lineup').mockResolvedValue(noLineup)
    const saveLineup = vi.spyOn(leagueApi, 'saveLineup')
    renderWithProviders(<LineupTab clubId={1} />)

    fireEvent.change(await screen.findByLabelText('Formação'), {
      target: { value: '3-1' },
    })
    fireEvent.change(slot('Goleiro'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar escalação' }))

    await waitFor(() =>
      expect(screen.getAllByText('Escolha o titular desta vaga.')).toHaveLength(
        4,
      ),
    )
    expect(saveLineup).not.toHaveBeenCalled()
  })
})
