import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../api/clubs'
import { playersApi } from '../api/players'
import type { PlayerPage } from '../api/types'
import { makeClub, makePlayer } from '../test/fixtures'
import { renderWithProviders } from '../test/renderWithProviders'
import { PlayersPage } from './PlayersPage'

const page: PlayerPage = {
  data: [
    makePlayer({ id: 2, name: 'Meia Lua', base_value: 1234.5 }),
    makePlayer({
      id: 3,
      name: 'Rui Prado',
      position: 'GOL',
      market_value: 37,
      club_id: 1,
    }),
  ],
  meta: { page: 1, limit: 10, total_items: 23, total_pages: 3 },
}

beforeEach(() => {
  vi.spyOn(clubsApi, 'list').mockResolvedValue([makeClub()])
})

function rowOf(name: string) {
  const row = screen.getByText(name).closest('tr')
  if (!row) {
    throw new Error(`Linha de ${name} não encontrada.`)
  }
  return within(row)
}

describe('PlayersPage', () => {
  it('shows money with a decimal comma and "Livre" for a free player', async () => {
    vi.spyOn(playersApi, 'list').mockResolvedValue(page)

    renderWithProviders(<PlayersPage />)

    await screen.findByText('Meia Lua')
    const freePlayer = rowOf('Meia Lua')
    expect(freePlayer.getByText('1.234,50')).toBeInTheDocument()
    expect(freePlayer.getByText('Livre')).toBeInTheDocument()

    const signedPlayer = rowOf('Rui Prado')
    expect(await signedPlayer.findByText('AGU')).toBeInTheDocument()
    expect(signedPlayer.getByText('37,00')).toBeInTheDocument()

    expect(screen.getByText('jogadores encontrados')).toHaveTextContent(
      '23 jogadores encontrados',
    )
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
  })

  it('asks the API for the next page', async () => {
    const list = vi.spyOn(playersApi, 'list').mockResolvedValue(page)
    renderWithProviders(<PlayersPage />)
    await screen.findByText('Meia Lua')

    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        sort: 'name',
        page: 2,
        limit: 10,
      }),
    )
  })

  it('sends only the filled filters, with the names the API expects', async () => {
    const list = vi.spyOn(playersApi, 'list').mockResolvedValue(page)
    renderWithProviders(<PlayersPage />)
    await screen.findByText('Meia Lua')

    fireEvent.change(screen.getByLabelText('Buscar pelo nome'), {
      target: { value: '  lua ' },
    })
    fireEvent.change(screen.getByLabelText('Posição'), {
      target: { value: 'MEI' },
    })
    fireEvent.change(screen.getByLabelText('Vínculo'), {
      target: { value: 'free' },
    })
    fireEvent.change(screen.getByLabelText('Idade mínima'), {
      target: { value: '20' },
    })
    fireEvent.change(screen.getByLabelText('Valor máximo'), {
      target: { value: '45.5' },
    })
    fireEvent.change(screen.getByLabelText('Ordenar por'), {
      target: { value: 'value_desc' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        search: 'lua',
        position: 'MEI',
        condition: undefined,
        free: true,
        club_id: undefined,
        min_age: 20,
        max_age: undefined,
        min_value: undefined,
        max_value: '45.5',
        sort: 'value_desc',
        page: 1,
        limit: 10,
      }),
    )
  })

  it('does not let "só livres" be combined with a club', async () => {
    vi.spyOn(playersApi, 'list').mockResolvedValue(page)
    renderWithProviders(<PlayersPage />)
    await screen.findByText('Meia Lua')

    fireEvent.change(screen.getByLabelText('Vínculo'), {
      target: { value: 'free' },
    })

    expect(screen.getByLabelText('Clube')).toBeDisabled()
    expect(
      screen.getByText('“Só livres” não se combina com o clube.'),
    ).toBeInTheDocument()
  })

  it('shows the API message when the list request is refused', async () => {
    vi.spyOn(playersApi, 'list').mockRejectedValue(
      new Error('min_age não pode ser maior que max_age.'),
    )

    renderWithProviders(<PlayersPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'min_age não pode ser maior que max_age.',
    )
  })
})
