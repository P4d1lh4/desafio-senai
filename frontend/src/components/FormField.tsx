import { type ComponentProps, type ReactNode, useId } from 'react'
import { cx } from '../classNames'
import { FieldContext, useFieldControl } from './fieldContext'

interface FormFieldProps {
  label: string
  error?: string
  hint?: ReactNode
  className?: string
  children: ReactNode
}

const CONTROL_CLASSES =
  'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 aria-invalid:border-rose-500 aria-invalid:focus:outline-rose-500/20'

export function FormField({
  label,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="mt-1">
        <FieldContext value={{ id, describedBy, invalid: Boolean(error) }}>
          {children}
        </FieldContext>
      </div>
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  const field = useFieldControl()
  return (
    <input
      id={field?.id}
      aria-invalid={field?.invalid || undefined}
      aria-describedby={field?.describedBy}
      className={cx(CONTROL_CLASSES, className)}
      {...props}
    />
  )
}

export function SelectInput({ className, ...props }: ComponentProps<'select'>) {
  const field = useFieldControl()
  return (
    <select
      id={field?.id}
      aria-invalid={field?.invalid || undefined}
      aria-describedby={field?.describedBy}
      className={cx(CONTROL_CLASSES, 'pr-8', className)}
      {...props}
    />
  )
}
