import type { ReactNode } from 'react'
import { cx } from '../classNames'

type AlertTone = 'success' | 'error' | 'warning' | 'info'

interface AlertProps {
  tone: AlertTone
  title?: string
  children?: ReactNode
  className?: string
}

const TONE_CLASSES: Record<AlertTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  error: 'border-rose-200 bg-rose-50 text-rose-950',
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  info: 'border-brand-100 bg-brand-50 text-slate-900',
}

const MARK_CLASSES: Record<AlertTone, string> = {
  success: 'bg-emerald-500',
  error: 'bg-rose-500',
  warning: 'bg-amber-500',
  info: 'bg-brand-600',
}

export function Alert({ tone, title, children, className }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'flex gap-3 rounded-xl border px-4 py-3 text-sm',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'mt-1.5 size-2 shrink-0 rounded-full',
          MARK_CLASSES[tone],
        )}
      />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title && 'mt-2')}>{children}</div>}
      </div>
    </div>
  )
}
