import type { ReactNode } from 'react'

interface PanelProps {
  title?: string
  children: ReactNode
}

export function Panel({ title, children }: PanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      {title && <h2 className="mb-4">{title}</h2>}
      {children}
    </section>
  )
}
