import type { ReactNode } from 'react'
import { cx } from '../classNames'
import { Alert } from './Alert'
import { Button } from './Button'
import { Spinner } from './Spinner'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
}

interface DataTableProps<T> {
  caption: string
  columns: readonly Column<T>[]
  rows: readonly T[] | undefined
  rowKey: (row: T) => string | number
  isLoading: boolean
  isRefreshing?: boolean
  error: Error | null
  emptyMessage: string
  onRetry?: () => void
}

const ALIGN_CLASSES = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  isLoading,
  isRefreshing = false,
  error,
  emptyMessage,
  onRetry,
}: DataTableProps<T>) {
  const refreshing = isRefreshing && !error && !isLoading && rows !== undefined

  function stateRow(content: ReactNode) {
    return (
      <tr>
        <td colSpan={columns.length} className="px-4 py-6">
          {content}
        </td>
      </tr>
    )
  }

  function body() {
    if (error) {
      return stateRow(
        <Alert tone="error" title="Não foi possível carregar a lista.">
          <p>{error.message}</p>
          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={onRetry}
            >
              Tentar de novo
            </Button>
          )}
        </Alert>,
      )
    }
    if (isLoading || !rows) {
      return stateRow(
        <p className="flex items-center gap-2 text-slate-500">
          <Spinner />
          Carregando...
        </p>,
      )
    }
    if (rows.length === 0) {
      return stateRow(<p className="text-slate-500">{emptyMessage}</p>)
    }
    return rows.map((row) => (
      <tr key={rowKey(row)} className="hover:bg-slate-50/70">
        {columns.map((column) => (
          <td
            key={column.header}
            className={cx(
              'px-3 py-2.5 whitespace-nowrap tabular-nums',
              ALIGN_CLASSES[column.align ?? 'left'],
            )}
          >
            {column.cell(row)}
          </td>
        ))}
      </tr>
    ))
  }

  return (
    <div className="relative">
      {refreshing && (
        <p className="absolute top-1.5 right-2 z-10 flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
          <Spinner />
          Atualizando...
        </p>
      )}
      <div className="max-w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table
          className="min-w-full text-sm"
          aria-busy={isLoading || refreshing || undefined}
        >
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={cx(
                    'px-3 py-2.5 whitespace-nowrap',
                    ALIGN_CLASSES[column.align ?? 'left'],
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {body()}
          </tbody>
        </table>
      </div>
    </div>
  )
}
