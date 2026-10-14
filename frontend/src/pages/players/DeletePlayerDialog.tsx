import { useDeletePlayer } from '../../api/players'
import type { Player } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { SuccessDialog } from '../../components/SuccessDialog'

interface DeletePlayerDialogProps {
  player: Player
  onClose: () => void
}

export function DeletePlayerDialog({
  player,
  onClose,
}: DeletePlayerDialogProps) {
  const deletePlayer = useDeletePlayer(player.id)

  if (deletePlayer.isSuccess) {
    return (
      <SuccessDialog
        title="Excluir jogador"
        message={`${player.name} foi excluído e saiu da lista de jogadores.`}
        onClose={onClose}
      />
    )
  }

  return (
    <ConfirmDialog
      title="Excluir jogador"
      confirmLabel="Excluir"
      tone="danger"
      pending={deletePlayer.isPending}
      error={deletePlayer.error}
      onConfirm={() => deletePlayer.submit()}
      onClose={onClose}
    >
      <p>
        Excluir <strong>{player.name}</strong>? Ele sai da lista de jogadores, e
        as transações e partidas antigas continuam no histórico.
      </p>
    </ConfirmDialog>
  )
}
