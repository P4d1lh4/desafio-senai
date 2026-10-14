import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../api/clubs'
import { makeClub } from '../test/fixtures'
import { renderWithProviders } from '../test/renderWithProviders'
import { ClubsPage } from './ClubsPage'

const clubs = [
  makeClub({
    id: 2,
    name: 'Delta FC',
    acronym: 'DEL',
    cash: 261.15,
    squad_value: 37,
    net_worth: 298.15,
  }),
  makeClub({ id: 1, name: 'Águias FC', acronym: 'AGU' }),
]

function clubNames() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('td')?.textContent)
}

describe('ClubsPage', () => {
  it('lists the clubs in the order the API returns, with money formatted', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue(clubs)

    renderWithProviders(<ClubsPage />)

    expect(await screen.findByText('Delta FC')).toBeInTheDocument()
    expect(clubNames()).toEqual(['Delta FC', 'Águias FC'])
    expect(screen.getByText('298,15')).toBeInTheDocument()
    expect(screen.getByText('261,15')).toBeInTheDocument()
  })

  it('asks the API to sort by net worth, from the highest', async () => {
    const list = vi.spyOn(clubsApi, 'list').mockResolvedValue(clubs)
    renderWithProviders(<ClubsPage />)
    await screen.findByText('Delta FC')

    fireEvent.change(screen.getByLabelText('Ordenar por'), {
      target: { value: 'net_worth_desc' },
    })

    await waitFor(() => expect(list).toHaveBeenLastCalledWith('net_worth_desc'))
  })

  it('creates a club with the acronym in capitals and shows the API result', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue([])
    const create = vi
      .spyOn(clubsApi, 'create')
      .mockResolvedValue(makeClub({ name: 'Águias FC', acronym: 'AGU' }))
    renderWithProviders(<ClubsPage />)
    expect(
      await screen.findByText('Nenhum clube cadastrado.'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Novo clube' }))
    fireEvent.change(screen.getByLabelText('Nome do clube'), {
      target: { value: ' Águias  FC ' },
    })
    fireEvent.change(screen.getByLabelText('Sigla'), {
      target: { value: 'agu' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Criar clube' }))

    expect(await screen.findByText('Águias FC entrou na liga.')).toBeVisible()
    expect(create).toHaveBeenCalledWith({ name: 'Águias FC', acronym: 'AGU' })
  })

  it('shows the acronym error next to the field without calling the API', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue([])
    const create = vi.spyOn(clubsApi, 'create')
    renderWithProviders(<ClubsPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Novo clube' }))
    fireEvent.change(screen.getByLabelText('Nome do clube'), {
      target: { value: 'Águias FC' },
    })
    fireEvent.change(screen.getByLabelText('Sigla'), {
      target: { value: 'AG' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Criar clube' }))

    expect(
      await screen.findByText('A sigla deve ter 3 letras.'),
    ).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })
})
