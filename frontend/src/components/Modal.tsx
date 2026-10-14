import { type ReactNode, useEffect, useEffectEvent, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../classNames'

interface ModalProps {
  title: string
  size?: 'md' | 'lg'
  closeDisabled?: boolean
  onClose: () => void
  children: ReactNode
}

const FOCUSABLE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function keepTabInside(event: KeyboardEvent, panel: HTMLElement) {
  const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const first = focusable.at(0) ?? panel
  const last = focusable.at(-1) ?? panel
  const active = document.activeElement
  const outside = !panel.contains(active)
  const atStart = outside || active === panel || active === first
  const atEnd = outside || active === last
  if (event.shiftKey ? atStart : atEnd) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}

function restoreFocus(opener: HTMLElement | null) {
  const target = opener?.isConnected
    ? opener
    : document.querySelector<HTMLElement>('h1')
  target?.focus()
}

export function Modal({
  title,
  size = 'md',
  closeDisabled = false,
  onClose,
  children,
}: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && !closeDisabled) {
      onClose()
    }
    if (event.key === 'Tab' && panelRef.current) {
      keepTabInside(event, panelRef.current)
    }
  })

  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    panelRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => handleKey(event)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      restoreFocus(opener)
    }
  }, [])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-[2px]">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          'my-auto w-full min-w-0 rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/5 focus:outline-none',
          size === 'lg' ? 'max-w-5xl' : 'max-w-xl',
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            aria-label="Fechar"
            disabled={closeDisabled}
            onClick={onClose}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5">
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap justify-end gap-2">{children}</div>
}
