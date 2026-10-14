import { Button } from './Button'

interface PaginationProps {
  page: number
  totalPages: number
  totalItems: number
  itemNoun: { one: string; other: string }
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemNoun,
  onPageChange,
}: PaginationProps) {
  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600"
    >
      <p aria-live="polite">
        <strong className="font-semibold text-slate-900 tabular-nums">
          {totalItems}
        </strong>{' '}
        {totalItems === 1 ? itemNoun.one : itemNoun.other}
      </p>
      {totalPages > 0 && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Anterior
          </Button>
          <span className="tabular-nums">
            Página {page} de {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </nav>
  )
}
