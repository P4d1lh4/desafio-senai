import { useState } from 'react'
import { useExportTransactions, useTransactions } from '../../api/market'
import {
  type Transaction,
  type TransactionFilters,
  TRANSACTION_TYPES,
  type TransactionType,
} from '../../api/types'
import { cx } from '../../classNames'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { type Column, DataTable } from '../../components/DataTable'
import { DetailList } from '../../components/DetailList'
import { FormField, SelectInput } from '../../components/FormField'
import { Panel } from '../../components/Panel'
import { formatDateTime, formatMoney, formatSignedMoney } from '../../format'
import { TRANSACTION_TYPE_LABELS } from '../../labels'

const NO_FILTERS: TransactionFilters = { types: [] }

const columns: Column<Transaction>[] = [
  {
    header: 'Data e hora',
    cell: (transaction) => formatDateTime(transaction.created_at),
  },
  {
    header: 'Tipo',
    cell: (transaction) => TRANSACTION_TYPE_LABELS[transaction.type],
  },
  {
    header: 'Jogador',
    cell: (transaction) => (
      <span className="font-medium text-slate-900">
        {transaction.player_name}
      </span>
    ),
  },
  {
    header: 'Valor',
    cell: (transaction) => formatMoney(transaction.value),
    align: 'right',
  },
  {
    header: 'Taxa ou comissão',
    cell: (transaction) => formatMoney(transaction.fee),
    align: 'right',
  },
  {
    header: 'Multa',
    cell: (transaction) => formatMoney(transaction.penalty),
    align: 'right',
  },
  {
    header: 'Lucro',
    cell: (transaction) =>
      transaction.profit === null ? '—' : formatMoney(transaction.profit),
    align: 'right',
  },
  {
    header: 'Variação do caixa',
    cell: (transaction) => (
      <span
        className={cx(
          'font-semibold',
          transaction.cash_change < 0 ? 'text-rose-700' : 'text-emerald-700',
        )}
      >
        {formatSignedMoney(transaction.cash_change)}
      </span>
    ),
    align: 'right',
  },
]

function playersInHistory(transactions: readonly Transaction[] = []) {
  const names = new Map<number, string>()
  for (const transaction of transactions) {
    if (!names.has(transaction.player_id)) {
      names.set(transaction.player_id, transaction.player_name)
    }
  }
  return [...names].map(([id, name]) => ({ id, name }))
}

export function HistoryTab({ clubId }: { clubId: number }) {
  const [filters, setFilters] = useState<TransactionFilters>(NO_FILTERS)
  const [exportedFilters, setExportedFilters] =
    useState<TransactionFilters | null>(null)
  const history = useTransactions(clubId, filters)
  const fullHistory = useTransactions(clubId, NO_FILTERS)
  const exportCsv = useExportTransactions(clubId)
  const playerOptions = playersInHistory(fullHistory.data?.data)

  function toggleType(type: TransactionType) {
    const selected = filters.types.includes(type)
    setFilters({
      ...filters,
      types: TRANSACTION_TYPES.filter((candidate) =>
        candidate === type ? !selected : filters.types.includes(candidate),
      ),
    })
  }

  function selectPlayer(value: string) {
    setFilters({ ...filters, player_id: value ? Number(value) : undefined })
  }

  function exportFiltered() {
    setExportedFilters(filters)
    exportCsv.submit(filters)
  }

  const summary = history.data?.summary
  const exportMatchesFilters = exportedFilters === filters

  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">Tipo</legend>
            <div className="mt-2 flex gap-4">
              {TRANSACTION_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex items-center gap-2 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={filters.types.includes(type)}
                    onChange={() => toggleType(type)}
                    className="size-4 rounded border-slate-300 accent-brand-600"
                  />
                  {TRANSACTION_TYPE_LABELS[type]}
                </label>
              ))}
            </div>
          </fieldset>
          <FormField label="Jogador" className="w-full sm:w-64">
            <SelectInput
              value={filters.player_id ?? ''}
              onChange={(event) => selectPlayer(event.target.value)}
            >
              <option value="">Todos</option>
              {playerOptions.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
            </SelectInput>
          </FormField>
          <Button
            variant="secondary"
            className="sm:ml-auto"
            pending={exportCsv.isPending}
            onClick={exportFiltered}
          >
            Exportar CSV
          </Button>
        </div>
        {exportMatchesFilters && exportCsv.error && (
          <Alert tone="error" className="mt-4">
            {exportCsv.error.message}
          </Alert>
        )}
        {exportMatchesFilters &&
          exportCsv.isSuccess &&
          !exportCsv.isPending && (
            <Alert tone="success" className="mt-4">
              Arquivo CSV baixado com os filtros aplicados.
            </Alert>
          )}
      </Panel>
      <DataTable
        caption="Histórico de transações"
        columns={columns}
        rows={history.data?.data}
        rowKey={(transaction) => transaction.id}
        isLoading={history.isPending}
        isRefreshing={history.isFetching}
        error={history.error}
        emptyMessage="Nenhuma transação encontrada."
        onRetry={() => void history.refetch()}
      />
      {summary && (
        <Panel title="Totais das transações filtradas">
          <DetailList
            items={[
              {
                label: 'Total pago em compras',
                value: formatMoney(summary.total_spent),
              },
              {
                label: 'Total recebido em vendas',
                value: formatMoney(summary.total_received),
              },
              {
                label: 'Total de taxas e comissões',
                value: formatMoney(summary.total_fees),
              },
              {
                label: 'Total de multas',
                value: formatMoney(summary.total_penalties),
              },
              {
                label: 'Lucro total',
                value: formatSignedMoney(summary.total_profit),
              },
            ]}
          />
        </Panel>
      )}
    </div>
  )
}
