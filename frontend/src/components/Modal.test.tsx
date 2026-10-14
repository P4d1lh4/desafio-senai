import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'
import { PageHeader } from './PageHeader'
import { SuccessDialog } from './SuccessDialog'

function renderConfirm(pending: boolean, onClose = vi.fn()) {
  const view = render(
    <ConfirmDialog
      title="Vender Meia Lua"
      confirmLabel="Confirmar venda"
      pending={pending}
      error={null}
      onConfirm={() => undefined}
      onClose={onClose}
    >
      <p>O clube recebe o valor de mercado.</p>
    </ConfirmDialog>,
  )
  return { ...view, onClose }
}

function PageWithDialog({ opener, open }: { opener: boolean; open: boolean }) {
  return (
    <>
      <PageHeader title="Jogadores" />
      {opener && <button type="button">Comprar</button>}
      {open && (
        <SuccessDialog
          title="Compra concluída"
          message="Meia Lua agora joga no Águias FC."
          onClose={() => undefined}
        />
      )}
    </>
  )
}

describe('Modal', () => {
  it('does not close while the action is pending', () => {
    const { onClose, rerender } = renderConfirm(true)

    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).not.toHaveBeenCalled()

    rerender(
      <ConfirmDialog
        title="Vender Meia Lua"
        confirmLabel="Confirmar venda"
        pending={false}
        error={null}
        onConfirm={() => undefined}
        onClose={onClose}
      >
        <p>O clube recebe o valor de mercado.</p>
      </ConfirmDialog>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('keeps Tab and Shift+Tab inside the dialog', () => {
    renderConfirm(false)
    const dialog = screen.getByRole('dialog')
    const close = screen.getByRole('button', { name: 'Fechar' })
    const confirm = screen.getByRole('button', { name: 'Confirmar venda' })

    confirm.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(close).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(confirm).toHaveFocus()

    dialog.focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(confirm).toHaveFocus()
  })

  it('returns focus to the button that opened it', () => {
    const { rerender } = render(<PageWithDialog opener open={false} />)
    screen.getByRole('button', { name: 'Comprar' }).focus()

    rerender(<PageWithDialog opener open />)
    expect(screen.getByRole('dialog')).toHaveFocus()
    rerender(<PageWithDialog opener open={false} />)

    expect(screen.getByRole('button', { name: 'Comprar' })).toHaveFocus()
  })

  it('moves focus to the page heading when the opener is gone', () => {
    const { rerender } = render(<PageWithDialog opener open={false} />)
    screen.getByRole('button', { name: 'Comprar' }).focus()

    rerender(<PageWithDialog opener open />)
    rerender(<PageWithDialog opener={false} open />)
    rerender(<PageWithDialog opener={false} open={false} />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })
})
