import type { ReactNode } from 'react'
import { cx } from '../classNames'

export interface DetailItem {
  label: string
  value: ReactNode
}

interface DetailListProps {
  items: readonly DetailItem[]
  size?: 'md' | 'lg'
}

export function DetailList({ items, size = 'md' }: DetailListProps) {
  return (
    <div className="@container">
      <dl
        className={cx(
          'grid grid-cols-2 gap-x-4 gap-y-3 @md:grid-cols-3',
          size === 'md' && '@3xl:grid-cols-5',
        )}
      >
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{item.label}</dt>
            <dd
              className={cx(
                'font-semibold text-slate-900 tabular-nums',
                size === 'lg' ? 'mt-1 text-2xl tracking-tight' : 'text-sm',
              )}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
