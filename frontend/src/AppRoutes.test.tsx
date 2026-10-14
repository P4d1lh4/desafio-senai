import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './AppRoutes'
import { renderWithProviders } from './test/renderWithProviders'

function renderAt(path: string) {
  renderWithProviders(<AppRoutes />, { route: path })
}

function pageHeading(name: string) {
  return screen.queryByRole('heading', { level: 1, name })
}

describe('AppRoutes', () => {
  it('redirects / to the players page and marks its menu link as active', () => {
    renderAt('/')

    expect(pageHeading('Jogadores')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Jogadores' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it.each(['Clubes', 'Partidas', 'Classificação'])(
    'opens %s from the menu and marks its link as active',
    (section) => {
      renderAt('/')
      const link = screen.getByRole('link', { name: section })

      fireEvent.click(link)

      expect(pageHeading(section)).toBeInTheDocument()
      expect(pageHeading('Jogadores')).not.toBeInTheDocument()
      expect(link).toHaveAttribute('aria-current', 'page')
    },
  )

  it('shows a not found page with a link back for unknown paths', () => {
    renderAt('/rota-inexistente')

    expect(pageHeading('Página não encontrada')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Voltar para o início' }))

    expect(pageHeading('Jogadores')).toBeInTheDocument()
  })
})
