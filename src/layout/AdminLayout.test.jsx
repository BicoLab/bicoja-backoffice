import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AdminLayout } from './AdminLayout'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AdminLayout adminName="Lucas Faria" onLogout={() => {}}>
        <p>conteúdo</p>
      </AdminLayout>
    </MemoryRouter>,
  )
}

describe('AdminLayout', () => {
  it('menu_showsSevenItemsInOrder', () => {
    renderAt('/')
    const menu = screen.getByRole('navigation', { name: 'Menu do painel' })
    const links = within(menu).getAllByRole('link')
    const names = ['Pendências', 'Cadastros', 'Denúncias', 'Serviços', 'Pagamentos', 'Usuários', 'Suspensões']
    expect(links).toHaveLength(7)
    links.forEach((link, i) => expect(link).toHaveAccessibleName(names[i]))
    expect(within(menu).getByText('Pessoas')).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: /Usuários/ })).toHaveAttribute('href', '/usuarios')
  })

  it('menu_marksCurrentRoute', () => {
    renderAt('/denuncias')
    const menu = screen.getByRole('navigation', { name: 'Menu do painel' })
    expect(within(menu).getByRole('link', { name: /Denúncias/ })).toHaveAttribute('aria-current', 'page')
    expect(within(menu).getByRole('link', { name: /Pendências/ })).not.toHaveAttribute('aria-current')
  })

  it('topBar_showsAdminNameThemeAndLogout', async () => {
    renderAt('/')
    expect(screen.getByText('Lucas Faria')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
    document.documentElement.dataset.tema = 'claro'
    await userEvent.click(screen.getByRole('button', { name: 'Alternar tema claro e escuro' }))
    expect(document.documentElement.dataset.tema).toBe('escuro')
    expect(localStorage.getItem('bj-tema')).toBe('escuro')
  })
})
