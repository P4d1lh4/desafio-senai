import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../api/clubs'
import { marketApi } from '../api/market'
import type { ClubDetail, Sale } from '../api/types'
import { makeClub, makePlayer, makeSquadPlayer } from '../test/fixtures'
import { renderWithProviders } from '../test/renderWithProviders'
import { ClubPage } from './ClubPage'

const club: ClubDetail = {
  ...makeClub({ cash: 261.15, squad_value: 74, net_worth: 335.15 }),
  players: [
    makeSquadPlayer({
      ...makePlayer({ id: 30, name: 'Rui Prado', position: 'GOL', club_id: 1 }),
      market_value: 37,
    }),
    makeSquadPlayer({
      id: 2,
      name: 'Meia Lua',
      contract: {
        purchase_value: 37,
        loyalty_until: '2027-03-02T10:15:00-03:00',
        remaining_days: 117,
        penalty_rate: 10,
      },
    }),
  ],
}

const sale: Sale = {
  id: 11,
  club_id: 1,
  player_id: 2,
  player_name: 'Meia Lua',
  type: 'VENDA',
  value: 40,
  fee: 0.3,
  penalty: 4,
  profit: 3,
  cash_change: 35.7,
  created_at: '2026-11-05T16:40:00-03:00',
  purchase_value: 37,
  remaining_days: 117,
  penalty_rate: 10,
  contract_status: 'RESCINDIDO',
  club_cash: 296.85,
}

function renderClub(route = '/clubes/1') {
  return renderWithProviders(<ClubPage />, { route, path: '/clubes/:clubId' })
}

function detail(label: string) {
  return screen.getByText(label).nextSibling
}

describe('ClubPage', () => {
  it('shows cash, squad value, net worth and the squad with its contract columns', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)

    renderClub()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Águias FC' }),
    ).toBeInTheDocument()
    expect(detail('Caixa')).toHaveTextContent('261,15')
    expect(detail('Valor do elenco')).toHaveTextContent('74,00')
    expect(detail('Patrimônio')).toHaveTextContent('335,15')

    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((row) => row.querySelector('td')?.textContent)).toEqual([
      'Rui Prado',
      'Meia Lua',
    ])
    const meiaLua = within(rows[1])
    expect(meiaLua.getByText('02/03/2027 10:15')).toBeInTheDocument()
    expect(meiaLua.getByText('117')).toBeInTheDocument()
    expect(meiaLua.getByText('10%')).toBeInTheDocument()
  })

  it('sells after confirmation and shows every value of the sale from the API', async () => {
    vi.spyOn(clubsApi, 'get').mockResolvedValue(club)
    const sell = vi.spyOn(marketApi, 'sell').mockResolvedValue(sale)
    renderClub()
    const meiaLuaRow = (await screen.findByText('Meia Lua')).closest('tr')
    if (!meiaLuaRow) {
      throw new Error('Linha do Meia Lua não encontrada.')
    }

    fireEvent.click(within(meiaLuaRow).getByRole('button', { name: 'Vender' }))
    expect(sell).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar venda' }))

    expect(
      await screen.findByText(/Meia Lua foi vendido e voltou a ficar livre/),
    ).toBeInTheDocument()
    expect(sell).toHaveBeenCalledTimes(1)
    expect(sell).toHaveBeenCalledWith(2)
    const result = within(screen.getByRole('dialog'))
    const values = (label: string) => result.getByText(label).nextSibling
    expect(values('Valor de compra')).toHaveTextContent('37,00')
    expect(values('Valor de venda')).toHaveTextContent('40,00')
    expect(values('Dias restantes')).toHaveTextContent('117')
    expect(values('Multa (10%)')).toHaveTextContent('4,00')
    expect(values('Lucro')).toHaveTextContent('3,00')
    expect(values('Comissão')).toHaveTextContent('0,30')
    expect(values('Crédito no caixa')).toHaveTextContent('35,70')
    expect(values('Novo caixa')).toHaveTextContent('296,85')
  })

  it('shows the API message when the club cannot be loaded', async () => {
    vi.spyOn(clubsApi, 'get').mockRejectedValue(
      new Error('Clube não encontrado.'),
    )

    renderClub('/clubes/99')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Clube não encontrado.',
    )
  })

  it('does not ask the API for an address that is not a club id', () => {
    const get = vi.spyOn(clubsApi, 'get')

    renderClub('/clubes/abc')

    expect(
      screen.getByRole('heading', { name: 'Clube não encontrado' }),
    ).toBeInTheDocument()
    expect(get).not.toHaveBeenCalled()
  })
})
