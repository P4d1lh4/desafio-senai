import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { playersApi } from '../../api/players'
import { makePlayer } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { CreatePlayerDialog } from './CreatePlayerDialog'

const VALID_FIELDS: Record<string, string> = {
  Posição: 'MEI',
  Agilidade: '85',
  Idade: '25',
  Velocidade: '70',
  Finalização: '68',
  Passe: '82',
  Drible: '79',
  Defesa: '55',
  Físico: '64',
  Potencial: '86',
}

function fillForm(name: string) {
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: name } })
  for (const [label, value] of Object.entries(VALID_FIELDS)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
}

describe('CreatePlayerDialog', () => {
  it('shows the error next to the name and does not call the API when the name is too short', async () => {
    const create = vi.spyOn(playersApi, 'create')
    renderWithProviders(<CreatePlayerDialog onClose={() => undefined} />)

    fillForm('Al')
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar jogador' }))

    const nameInput = screen.getByLabelText('Nome')
    await waitFor(() => expect(nameInput).toHaveAttribute('aria-invalid'))
    expect(nameInput).toHaveAccessibleDescription(
      expect.stringContaining('O nome deve ter de 3 a 100 caracteres.'),
    )
    expect(create).not.toHaveBeenCalled()
  })

  it('sends the typed player and shows the overall and base value from the API', async () => {
    const create = vi
      .spyOn(playersApi, 'create')
      .mockResolvedValue(
        makePlayer({ overall: 75, base_value: 40, market_value: 40 }),
      )
    renderWithProviders(<CreatePlayerDialog onClose={() => undefined} />)

    fillForm('  Meia   Lua ')
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar jogador' }))

    expect(
      await screen.findByText('Meia Lua foi cadastrado como livre e apto.'),
    ).toBeInTheDocument()
    expect(create).toHaveBeenCalledWith({
      name: 'Meia Lua',
      position: 'MEI',
      agility: 85,
      age: 25,
      pace: 70,
      shooting: 68,
      passing: 82,
      dribbling: 79,
      defending: 55,
      physical: 64,
      potential: 86,
    })
    expect(screen.getByText('Overall').nextSibling).toHaveTextContent('75')
    expect(screen.getByText('Valor base').nextSibling).toHaveTextContent(
      '40,00',
    )
  })

  it('describes the bond and condition the API returned', async () => {
    vi.spyOn(playersApi, 'create').mockResolvedValue(
      makePlayer({ condition: 'MAL_CONDICIONADO', club_id: 1 }),
    )
    renderWithProviders(<CreatePlayerDialog onClose={() => undefined} />)

    fillForm('Meia Lua')
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar jogador' }))

    expect(
      await screen.findByText(
        'Meia Lua foi cadastrado como contratado e mal condicionado.',
      ),
    ).toBeInTheDocument()
  })

  it('keeps the form open and shows the API message on refusal', async () => {
    vi.spyOn(playersApi, 'create').mockRejectedValue(
      new Error('A soma dos seis atributos passa de 480.'),
    )
    renderWithProviders(<CreatePlayerDialog onClose={() => undefined} />)

    fillForm('Meia Lua')
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar jogador' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A soma dos seis atributos passa de 480.',
    )
    expect(screen.getByLabelText('Nome')).toBeInTheDocument()
  })
})
