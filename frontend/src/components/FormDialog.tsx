import type { FormEventHandler, ReactNode } from 'react'
import { Alert } from './Alert'
import { Button } from './Button'
import { Modal, ModalActions } from './Modal'

interface FormDialogProps {
  title: string
  submitLabel: string
  pending: boolean
  error: Error | null
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
  children: ReactNode
}

export function FormDialog({
  title,
  submitLabel,
  pending,
  error,
  onSubmit,
  onClose,
  children,
}: FormDialogProps) {
  return (
    <Modal title={title} closeDisabled={pending} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {children}
        {error && <Alert tone="error">{error.message}</Alert>}
        <ModalActions>
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" pending={pending}>
            {submitLabel}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  )
}
