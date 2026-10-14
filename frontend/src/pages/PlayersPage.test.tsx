import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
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

  it('offers Comprar and Excluir only on free players', async () => {
    vi.spyOn(playersApi, 'list').mockResolvedValue(page)

    renderWithProviders(<PlayersPage />)

    await screen.findByText('Meia Lua')
    const freePlayer = rowOf('Meia Lua')
    const signedPlayer = rowOf('Rui Prado')
    for (const action of ['Comprar', 'Excluir']) {
      expect(freePlayer.getByRole('button', { name: action })).toBeVisible()
      expect(signedPlayer.queryByRole('button', { name: action })).toBeNull()
    }
    expect(signedPlayer.getByRole('button', { name: 'Editar' })).toBeVisible()
  })

  it('deletes a free player after confirmation and reloads the list', async () => {
    const list = vi.spyOn(playersApi, 'list').mockResolvedValue(page)
    const remove = vi.spyOn(playersApi, 'remove').mockResolvedValue(undefined)
    renderWithProviders(<PlayersPage />)
    await screen.findByText('Meia Lua')

    fireEvent.click(rowOf('Meia Lua').getByRole('button', { name: 'Excluir' }))
    const confirmation = within(screen.getByRole('dialog'))
    expect(remove).not.toHaveBeenCalled()
    fireEvent.click(confirmation.getByRole('button', { name: 'Excluir' }))

    expect(
      await screen.findByText(
        'Meia Lua foi excluído e saiu da lista de jogadores.',
      ),
    ).toBeInTheDocument()
    expect(remove).toHaveBeenCalledWith(2)
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2))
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

  it('keeps the current rows and shows "Atualizando..." while another sort loads', async () => {
    const list = vi.spyOn(playersApi, 'list').mockResolvedValue(page)
    renderWithProviders(<PlayersPage />)
    await screen.findByText('Meia Lua')
    let answer: (next: PlayerPage) => void = () => {}
    list.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )

    fireEvent.change(screen.getByLabelText('Ordenar por'), {
      target: { value: 'value_desc' },
    })

    expect(await screen.findByText('Atualizando...')).toBeVisible()
    expect(screen.getByText('Meia Lua')).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Jogadores' })
    expect(table).toHaveAttribute('aria-busy', 'true')

    act(() =>
      answer({ ...page, data: [makePlayer({ id: 9, name: 'Otto Rangel' })] }),
    )

    expect(await screen.findByText('Otto Rangel')).toBeInTheDocument()
    expect(screen.queryByText('Atualizando...')).not.toBeInTheDocument()
    expect(table).not.toHaveAttribute('aria-busy')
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

  it('shows the API message when the clubs cannot be loaded and keeps the table', async () => {
    vi.spyOn(clubsApi, 'list').mockRejectedValue(
      new ApiError(500, 'Erro ao consultar os clubes.'),
    )
    vi.spyOn(playersApi, 'list').mockResolvedValue(page)

    renderWithProviders(<PlayersPage />)

    await screen.findByText('Rui Prado')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar os clubes.')
    expect(alert).toHaveTextContent('Erro ao consultar os clubes.')
    const signedPlayer = rowOf('Rui Prado')
    expect(signedPlayer.queryByText(/Clube/)).toBeNull()
    expect(signedPlayer.getByText('—')).toBeInTheDocument()
    expect(rowOf('Meia Lua').getByText('Livre')).toBeInTheDocument()
  })
})
