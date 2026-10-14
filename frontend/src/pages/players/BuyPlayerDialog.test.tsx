import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clubsApi } from '../../api/clubs'
import { marketApi } from '../../api/market'
import type { Purchase } from '../../api/types'
import { makeClub, makePlayer } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { BuyPlayerDialog } from './BuyPlayerDialog'

const purchase: Purchase = {
  id: 10,
  club_id: 1,
  player_id: 2,
  player_name: 'Meia Lua',
  type: 'COMPRA',
  value: 37,
  fee: 1.85,
  penalty: 0,
  profit: null,
  cash_change: -38.85,
  created_at: '2026-11-02T10:15:00-03:00',
  contract: {
    purchase_value: 37,
    loyalty_until: '2027-03-02T10:15:00-03:00',
    status: 'ATIVO',
  },
  club_cash: 261.15,
}

function detail(label: string) {
  return screen.getByText(label).nextSibling
}

describe('BuyPlayerDialog', () => {
  it('sends the date in Brasília time and shows value, fee, total cost, loyalty end and new cash', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue([makeClub()])
    const buy = vi.spyOn(marketApi, 'buy').mockResolvedValue(purchase)
    renderWithProviders(
      <BuyPlayerDialog
        player={makePlayer({ market_value: 37 })}
        onClose={() => undefined}
      />,
    )

    await screen.findByRole('option', { name: /Águias FC/ })
    fireEvent.change(screen.getByLabelText('Clube comprador'), {
      target: { value: '1' },
    })
    fireEvent.change(screen.getByLabelText('Fim da fidelidade'), {
      target: { value: '2027-03-02T10:15' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }))

    expect(
      await screen.findByText('Meia Lua agora joga no Águias FC.'),
    ).toBeInTheDocument()
    expect(buy).toHaveBeenCalledWith(2, {
      club_id: 1,
      loyalty_until: '2027-03-02T10:15-03:00',
    })
    expect(detail('Valor')).toHaveTextContent('37,00')
    expect(detail('Taxa')).toHaveTextContent('1,85')
    expect(detail('Custo total (valor + taxa)')).toHaveTextContent('38,85')
    expect(detail('Fim da fidelidade')).toHaveTextContent('02/03/2027 10:15')
    expect(detail('Novo caixa')).toHaveTextContent('261,15')
  })

  it('stays open while the purchase is pending and then shows its result', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue([makeClub()])
    let answer: (result: Purchase) => void = () => {}
    vi.spyOn(marketApi, 'buy').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    const onClose = vi.fn()
    renderWithProviders(
      <BuyPlayerDialog player={makePlayer()} onClose={onClose} />,
    )
    await screen.findByRole('option', { name: /Águias FC/ })
    fireEvent.change(screen.getByLabelText('Clube comprador'), {
      target: { value: '1' },
    })
    fireEvent.change(screen.getByLabelText('Fim da fidelidade'), {
      target: { value: '2027-03-02T10:15' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled(),
    )

    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    act(() => answer(purchase))

    expect(
      await screen.findByText('Meia Lua agora joga no Águias FC.'),
    ).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('asks for the club and the date before sending', async () => {
    vi.spyOn(clubsApi, 'list').mockResolvedValue([makeClub()])
    const buy = vi.spyOn(marketApi, 'buy')
    renderWithProviders(
      <BuyPlayerDialog player={makePlayer()} onClose={() => undefined} />,
    )
    await screen.findByRole('option', { name: /Águias FC/ })

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar compra' }))

    expect(
      await screen.findByText('Escolha o clube comprador.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informe a data e a hora do fim da fidelidade.'),
    ).toBeInTheDocument()
    expect(buy).not.toHaveBeenCalled()
  })
})
