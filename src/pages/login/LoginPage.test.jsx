import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/ApiError'
import { getToken } from '../../auth/session'
import { ADMIN, createMockApi, renderApp } from '../../test/renderApp'

async function fillAndSubmit(email = ADMIN.email, password = ADMIN.password) {
  await userEvent.type(screen.getByLabelText('E-mail'), email)
  await userEvent.type(screen.getByLabelText('Senha'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('LoginPage', () => {
  it('login_wrongPassword_showsMessage', async () => {
    renderApp('/login')
    await fillAndSubmit(ADMIN.email, 'outra-senha')
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
    expect(getToken()).toBeNull()
  })

  it('login_nonAdmin_showsNotTeamMessage', async () => {
    renderApp('/login', createMockApi({ me: async () => ({ id: 'u01', name: 'Joana da Silva', admin: false }) }))
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Esta conta não é da equipe do Bico Já')
    expect(getToken()).toBeNull()
    expect(screen.getByTestId('route')).toHaveTextContent('/login')
  })

  it('login_success_goesToReturnRoute', async () => {
    renderApp('/login?volta=%2Fdenuncias%3Fstatus%3DOPEN')
    await fillAndSubmit()
    expect(await screen.findByRole('heading', { name: 'Denúncias' })).toBeInTheDocument()
    expect(screen.getByTestId('route')).toHaveTextContent('/denuncias?status=OPEN')
    expect(screen.getByText('Lucas Faria')).toBeInTheDocument()
    expect(sessionStorage.getItem('bj-admin-token')).toBe('mock-token')
    expect(localStorage.getItem('bj-admin-token')).toBeNull()
  })

  it.each(['//site-de-fora.com', '/\\site-de-fora.com', 'https://site-de-fora.com'])('login_externalReturnRoute_goesHome %s', async (target) => {
    renderApp(`/login?volta=${encodeURIComponent(target)}`)
    await fillAndSubmit()
    expect(await screen.findByRole('heading', { name: 'Pendências' })).toBeInTheDocument()
    expect(screen.getByTestId('route').textContent).toBe('/')
  })

  it('login_emptyFields_showsFieldErrors', async () => {
    const login = vi.fn()
    renderApp('/login', createMockApi({ login }))
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Escreva um e-mail válido.')
    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription('Escreva sua senha.')
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
    expect(login).not.toHaveBeenCalled()
  })

  it('login_serverDown_showsMessage', async () => {
    const login = async () => {
      throw new ApiError(0, 'Não foi possível falar com o servidor')
    }
    renderApp('/login', createMockApi({ login }))
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor')
  })

  it('login_doubleClick_sendsOneRequest', async () => {
    const login = vi.fn(() => new Promise(() => {}))
    renderApp('/login', createMockApi({ login }))
    await fillAndSubmit()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(login).toHaveBeenCalledTimes(1)
  })

  it('showPassword_togglesFieldType', async () => {
    renderApp('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    await waitFor(() => expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password'))
  })
})
