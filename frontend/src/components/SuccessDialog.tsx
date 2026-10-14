import { Alert } from './Alert'
import { Button } from './Button'
import { type DetailItem, DetailList } from './DetailList'
import { Modal, ModalActions } from './Modal'

interface SuccessDialogProps {
  title: string
  message: string
  details?: readonly DetailItem[]
  onClose: () => void
}

export function SuccessDialog({
  title,
  message,
  details,
  onClose,
}: SuccessDialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <Alert tone="success" title={message}>
        {details && <DetailList items={details} />}
      </Alert>
      <ModalActions>
        <Button onClick={onClose}>Fechar</Button>
      </ModalActions>
    </Modal>
  )
}
