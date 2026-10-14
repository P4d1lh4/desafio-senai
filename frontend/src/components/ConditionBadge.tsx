import type { Condition } from '../api/types'
import { cx } from '../classNames'
import { CONDITION_LABELS } from '../labels'

const CONDITION_CLASSES: Record<Condition, string> = {
  APTO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  MAL_CONDICIONADO: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  DOENTE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

export function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <span
      className={cx(
        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        CONDITION_CLASSES[condition],
      )}
    >
      {CONDITION_LABELS[condition]}
    </span>
  )
}
