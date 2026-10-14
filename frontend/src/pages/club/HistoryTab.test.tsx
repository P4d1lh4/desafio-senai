import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { marketApi } from '../../api/market'
import type { TransactionHistory } from '../../api/types'
import { saveFile } from '../../saveFile'
import { renderWithProviders } from '../../test/renderWithProviders'
import { HistoryTab } from './HistoryTab'

vi.mock('../../saveFile', () => ({ saveFile: vi.fn() }))

const history: TransactionHistory = {
  data: [
    {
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
    },
    {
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
    },
  ],
  summary: {
    total_spent: 38.85,
    total_received: 35.7,
    total_fees: 2.15,
    total_penalties: 4,
    total_profit: 3,
  },
}

function summaryValue(label: string) {
  return screen.getByText(label).nextSibling
}

describe('HistoryTab', () => {
  it('shows the signed cash change and the summary totals from the API', async () => {
    vi.spyOn(marketApi, 'transactions').mockResolvedValue(history)

    renderWithProviders(<HistoryTab clubId={1} />)

    await screen.findByText('+35,70')
    const rows = screen.getAllByRole('row').slice(1)
    expect(within(rows[0]).getByText('+35,70')).toBeInTheDocument()
    expect(within(rows[0]).getByText('05/11/2026 16:40')).toBeInTheDocument()
    expect(within(rows[1]).getByText('-38,85')).toBeInTheDocument()
    expect(within(rows[1]).getByText('—')).toBeInTheDocument()

    expect(summaryValue('Total pago em compras')).toHaveTextContent('38,85')
    expect(summaryValue('Total recebido em vendas')).toHaveTextContent('35,70')
    expect(summaryValue('Total de taxas e comissões')).toHaveTextContent('2,15')
    expect(summaryValue('Total de multas')).toHaveTextContent('4,00')
    expect(summaryValue('Lucro total')).toHaveTextContent('+3,00')
  })

  it('shows a negative total profit with its minus sign', async () => {
    vi.spyOn(marketApi, 'transactions').mockResolvedValue({
      ...history,
      summary: { ...history.summary, total_profit: -7.5 },
    })

    renderWithProviders(<HistoryTab clubId={1} />)

    expect(await screen.findByText('Lucro total')).toBeInTheDocument()
    expect(summaryValue('Lucro total')).toHaveTextContent('-7,50')
  })

  it('filters by type and by a player taken from the history', async () => {
    const transactions = vi
      .spyOn(marketApi, 'transactions')
      .mockResolvedValue(history)
    renderWithProviders(<HistoryTab clubId={1} />)
    await screen.findByRole('option', { name: 'Meia Lua' })

    fireEvent.click(screen.getByLabelText('Venda'))
    fireEvent.change(screen.getByLabelText('Jogador'), {
      target: { value: '2' },
    })

    await waitFor(() =>
      expect(transactions).toHaveBeenLastCalledWith(1, {
        types: ['VENDA'],
        player_id: 2,
      }),
    )
  })

  it('shows the API message when the filter is refused', async () => {
    vi.spyOn(marketApi, 'transactions').mockImplementation((_, filters) =>
      filters.player_id
        ? Promise.reject(new Error('Jogador não encontrado.'))
        : Promise.resolve(history),
    )
    renderWithProviders(<HistoryTab clubId={1} />)
    await screen.findByRole('option', { name: 'Meia Lua' })

    fireEvent.change(screen.getByLabelText('Jogador'), {
      target: { value: '2' },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Jogador não encontrado.',
    )
  })

  it('downloads the CSV from the API with the active filters', async () => {
    vi.spyOn(marketApi, 'transactions').mockResolvedValue(history)
    const csv = new Blob(['data_hora;tipo\n'], { type: 'text/csv' })
    const exportTransactions = vi
      .spyOn(marketApi, 'exportTransactions')
      .mockResolvedValue(csv)
    renderWithProviders(<HistoryTab clubId={1} />)
    await screen.findByRole('option', { name: 'Meia Lua' })

    fireEvent.click(screen.getByLabelText('Compra'))
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    expect(
      await screen.findByText('Arquivo CSV baixado com os filtros aplicados.'),
    ).toBeInTheDocument()
    expect(exportTransactions).toHaveBeenCalledWith(1, { types: ['COMPRA'] })
    expect(saveFile).toHaveBeenCalledWith(csv, 'historico-clube-1.csv')
  })

  it('drops the CSV message once the filters change', async () => {
    vi.spyOn(marketApi, 'transactions').mockResolvedValue(history)
    vi.spyOn(marketApi, 'exportTransactions').mockResolvedValue(
      new Blob(['data_hora;tipo\n'], { type: 'text/csv' }),
    )
    renderWithProviders(<HistoryTab clubId={1} />)
    await screen.findByRole('option', { name: 'Meia Lua' })
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }))
    const message = 'Arquivo CSV baixado com os filtros aplicados.'
    expect(await screen.findByText(message)).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Venda'))

    expect(screen.queryByText(message)).not.toBeInTheDocument()
  })
})
