import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { type Column, DataTable } from './DataTable'

interface Row {
  id: number
  name: string
}

const columns: Column<Row>[] = [{ header: 'Nome', cell: (row) => row.name }]

function renderTable(props: {
  rows?: Row[]
  isLoading?: boolean
  isRefreshing?: boolean
  error?: Error | null
  onRetry?: () => void
}) {
  render(
    <DataTable
      caption="Jogadores"
      columns={columns}
      rows={props.rows}
      rowKey={(row) => row.id}
      isLoading={props.isLoading ?? false}
      isRefreshing={props.isRefreshing}
      error={props.error ?? null}
      emptyMessage="Nenhum jogador encontrado."
      onRetry={props.onRetry}
    />,
  )
}

describe('DataTable', () => {
  it('shows the loading state while the list has not arrived', () => {
    renderTable({ isLoading: true })

    expect(screen.getByText('Carregando...')).toBeInTheDocument()
  })

  it('shows the empty message for an empty list', () => {
    renderTable({ rows: [] })

    expect(screen.getByText('Nenhum jogador encontrado.')).toBeInTheDocument()
  })

  it('shows the API message on error and retries on request', () => {
    const onRetry = vi.fn()
    renderTable({
      error: new ApiError(400, 'Faixa de idade inválida.'),
      onRetry,
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Faixa de idade inválida.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders one row per item, in the given order', () => {
    renderTable({
      rows: [
        { id: 2, name: 'Meia Lua' },
        { id: 1, name: 'Ana Lima' },
      ],
    })

    const cells = screen.getAllByRole('cell').map((cell) => cell.textContent)
    expect(cells).toEqual(['Meia Lua', 'Ana Lima'])
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy')
    expect(screen.queryByText('Atualizando...')).not.toBeInTheDocument()
  })

  it('keeps the rows on screen and marks the table busy while it refreshes', () => {
    renderTable({ rows: [{ id: 2, name: 'Meia Lua' }], isRefreshing: true })

    expect(screen.getByRole('cell')).toHaveTextContent('Meia Lua')
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('Atualizando...')).toBeVisible()
  })

  it('shows only the first-load spinner while nothing has arrived yet', () => {
    renderTable({ isLoading: true, isRefreshing: true })

    expect(screen.getByText('Carregando...')).toBeInTheDocument()
    expect(screen.queryByText('Atualizando...')).not.toBeInTheDocument()
  })
})
