import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/ApiError'
import { saveToken } from '../../auth/session'
import { createMockApi, renderApp } from '../../test/renderApp'

const OFFLINE = 'Não foi possível falar com o servidor'

async function openPage(api = createMockApi()) {
  saveToken('mock-token')
  renderApp('/suspensoes', api)
  await screen.findByRole('table')
  return api
}

const rowOf = (name) => screen.getByText(name).closest('tr')

async function openRevoke(name) {
  await userEvent.click(within(rowOf(name)).getByRole('button', { name: `Revogar a suspensão de ${name}` }))
  return screen.getByRole('dialog', { name: `Revogar a suspensão de ${name.split(' ')[0]}?` })
}

const confirm = (modal) => within(modal).getByRole('button', { name: 'Revogar' })

describe('SuspensionsPage', () => {
  it('automaticSuspension_showsAteAAnalise', async () => {
    await openPage()
    const row = rowOf('Paulo Rocha')
    expect(row).toHaveTextContent('Até a análise')
    expect(row).toHaveTextContent('Automática')
    expect(row).toHaveTextContent('10/12/2026')
    expect(row).toHaveTextContent('Denúncia grave: ameaça à contratante (D-118).')
  })

  it('adminSuspension_showsEndDateAndWhoSuspended', async () => {
    await openPage()
    const row = rowOf('Carlos Mendes')
    expect(row).toHaveTextContent('01/12/2026')
    expect(row).toHaveTextContent('31/12/2026')
    expect(row).toHaveTextContent('Lucas Faria')
  })

  it('adminSuspension_withoutEnd_showsSemPrazo', async () => {
    const api = createMockApi()
    saveToken('mock-token')
    await api.suspendUser('u01', 0, 'Fraude')
    await openPage(api)
    expect(rowOf('Joana da Silva')).toHaveTextContent('Sem prazo')
  })

  it('revoke_removesFromList', async () => {
    const api = await openPage()
    const modal = await openRevoke('Carlos Mendes')
    expect((await api.suspensions()).map((s) => s.user.name)).toContain('Carlos Mendes')
    await userEvent.click(confirm(modal))
    expect(await screen.findByText('Suspensão de Carlos revogada.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Carlos Mendes')).not.toBeInTheDocument())
    expect(screen.getByText('Paulo Rocha')).toBeInTheDocument()
  })

  it('revoke_cancel_keepsSuspension', async () => {
    const revokeSuspension = vi.fn()
    await openPage(createMockApi({ revokeSuspension }))
    const modal = await openRevoke('Carlos Mendes')
    await userEvent.click(within(modal).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(revokeSuspension).not.toHaveBeenCalled()
  })

  it('revoke_doubleClick_sendsOneRequest', async () => {
    const revokeSuspension = vi.fn(() => new Promise(() => {}))
    await openPage(createMockApi({ revokeSuspension }))
    const modal = await openRevoke('Carlos Mendes')
    await userEvent.dblClick(confirm(modal))
    expect(revokeSuspension).toHaveBeenCalledTimes(1)
    expect(confirm(modal)).toBeDisabled()
  })

  it('revoke_serverError_showsMessageAndAllowsRetry', async () => {
    const revokeSuspension = async () => {
      throw new ApiError(0, OFFLINE)
    }
    await openPage(createMockApi({ revokeSuspension }))
    const modal = await openRevoke('Carlos Mendes')
    await userEvent.click(confirm(modal))
    expect(await within(modal).findByRole('alert')).toHaveTextContent(OFFLINE)
    expect(confirm(modal)).toBeEnabled()
  })

  it('list_serverError_showsMessageAndRetry', async () => {
    const api = createMockApi()
    const suspensions = api.suspensions
    let down = true
    api.suspensions = () => (down ? Promise.reject(new ApiError(0, OFFLINE)) : suspensions())
    saveToken('mock-token')
    renderApp('/suspensoes', api)
    expect(await screen.findByText(OFFLINE)).toBeInTheDocument()
    down = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('list_empty_showsEmptyState', async () => {
    saveToken('mock-token')
    renderApp('/suspensoes', createMockApi({ suspensions: async () => [] }))
    expect(await screen.findByText('Nenhuma conta suspensa')).toBeInTheDocument()
  })
})
