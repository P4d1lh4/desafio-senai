import type { ReactNode } from 'react'
import { Alert } from './Alert'
import { Button } from './Button'
import { Modal, ModalActions } from './Modal'

interface ConfirmDialogProps {
  title: string
  confirmLabel: string
  tone?: 'primary' | 'danger'
  pending: boolean
  error: Error | null
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}

export function ConfirmDialog({
  title,
  confirmLabel,
  tone = 'primary',
  pending,
  error,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} closeDisabled={pending} onClose={onClose}>
      <div className="space-y-4 text-sm text-slate-700">
        {children}
        {error && <Alert tone="error">{error.message}</Alert>}
      </div>
      <ModalActions>
        <Button variant="secondary" disabled={pending} onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant={tone === 'danger' ? 'danger' : 'primary'}
          pending={pending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  )
}
