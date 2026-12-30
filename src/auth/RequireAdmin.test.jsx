import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/ApiError'
import { createHttp } from '../api/http'
import { httpApi } from '../api/httpApi'
import { createMockApi, renderApp } from '../test/renderApp'
import { getToken, notifyUnauthorized, saveToken } from './session'

const EXPIRED = 'Sua sessão terminou. Entre de novo.'

describe('RequireAdmin', () => {
  it('noSession_redirectsToLogin', async () => {
    renderApp('/denuncias?status=OPEN')
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument()
    expect(screen.getByTestId('route')).toHaveTextContent('/login?volta=%2Fdenuncias%3Fstatus%3DOPEN')
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument()
  })

  it('expiredSession_redirectsToLoginWithNotice', async () => {
    saveToken('token-vencido')
    const fetch = async () => new Response(JSON.stringify({ message: 'Não autenticado', fields: {} }), { status: 401 })
    renderApp('/pagamentos', httpApi(createHttp({ baseUrl: '/api', getToken, onUnauthorized: notifyUnauthorized, fetch })))
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument()
    expect(screen.getByTestId('route')).toHaveTextContent('/login?volta=%2Fpagamentos')
    expect(getToken()).toBeNull()
  })

  it('sessionExpiresWhileWorking_redirectsToLoginWithNotice', async () => {
    saveToken('mock-token')
    renderApp('/usuarios')
    await screen.findByRole('heading', { name: 'Usuários' })
    act(() => notifyUnauthorized())
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument()
    expect(screen.getByTestId('route')).toHaveTextContent('/login?volta=%2Fusuarios')
  })

  it('savedToken_restoresSession', async () => {
    saveToken('mock-token')
    renderApp('/servicos')
    expect(await screen.findByRole('heading', { name: 'Serviços' })).toBeInTheDocument()
  })

  it('savedToken_nonAdmin_redirectsToLogin', async () => {
    saveToken('mock-token')
    renderApp('/servicos', createMockApi({ me: async () => ({ id: 'u01', admin: false }) }))
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('serverDownOnRestore_keepsTokenAndRetries', async () => {
    saveToken('mock-token')
    const api = createMockApi()
    const me = vi.fn(api.me).mockRejectedValueOnce(new ApiError(0, 'Não foi possível falar com o servidor'))
    renderApp('/servicos', { ...api, me })
    expect(await screen.findByText('Não foi possível falar com o servidor')).toBeInTheDocument()
    expect(getToken()).toBe('mock-token')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('heading', { name: 'Serviços' })).toBeInTheDocument()
  })

  it('logout_clearsTokenAndGoesToLogin', async () => {
    saveToken('mock-token')
    renderApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument()
  })
})
