import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/ApiError'
import { saveToken } from '../../auth/session'
import { createMockApi, renderApp } from '../../test/renderApp'

const REASON_REQUIRED = 'Escreva o motivo. A pessoa recebe esse texto.'
const OFFLINE = 'Não foi possível falar com o servidor'

async function openPage(api = createMockApi()) {
  saveToken('mock-token')
  renderApp('/usuarios', api)
  await screen.findByRole('table')
  return api
}

const tab = (name) => screen.getByRole('button', { name })
const people = () => screen.getAllByRole('row').slice(1).map((row) => row.querySelector('.pessoa b').textContent)
const rowOf = (name) => screen.getByText(name).closest('tr')

async function openUser(name) {
  await userEvent.click(within(rowOf(name)).getByRole('button', { name: `Ver ${name}` }))
  const drawer = await screen.findByRole('dialog', { name })
  await within(drawer).findByText('CPF')
  return drawer
}

async function openSuspend(name) {
  const drawer = await openUser(name)
  await userEvent.click(within(drawer).getByRole('button', { name: 'Suspender' }))
  return screen.getByRole('dialog', { name: `Suspender ${name}?` })
}

const confirm = (modal) => within(modal).getByRole('button', { name: 'Suspender' })

describe('UsersPage', () => {
  it('list_showsSkillsRatingsJobsAndStatus', async () => {
    await openPage()
    expect(screen.getByText('17 pessoas')).toBeInTheDocument()
    const joana = rowOf('Joana da Silva')
    expect(joana).toHaveTextContent('Popular')
    expect(joana).toHaveTextContent('Limpeza, Bar e restaurante, Eventos')
    expect(joana).toHaveTextContent('Profissional 4,9')
    expect(joana).toHaveTextContent('Contratante 4,7')
    expect(within(joana).getByText('31')).toBeInTheDocument()
    expect(within(joana).getByText('Ativa')).toBeInTheDocument()
    expect(rowOf('Marlene Souza')).toHaveTextContent('Só contrata')
    expect(rowOf('Marlene Souza')).toHaveTextContent('Contratante 5,0')
    expect(rowOf('Tiago Ramos')).toHaveTextContent('Sem notas')
    expect(within(rowOf('Tiago Ramos')).getByText('Em análise')).toBeInTheDocument()
    expect(within(rowOf('Renato Dias')).getByText('Devolvido')).toBeInTheDocument()
    expect(within(rowOf('Paulo Rocha')).getByText('Suspensa')).toBeInTheDocument()
  })

  it('tab_trabalham_listsOnlyUsersWhoWork', async () => {
    await openPage()
    await userEvent.click(tab('Trabalham'))
    await waitFor(() => expect(people()).not.toContain('Marlene Souza'))
    expect(people()).toHaveLength(11)
    expect(screen.queryByText('Só contrata')).not.toBeInTheDocument()
    expect(tab('Trabalham')).toHaveAttribute('aria-pressed', 'true')
  })

  it('tab_soContratam_listsOnlyUsersWhoDoNotWork', async () => {
    await openPage()
    await userEvent.click(tab('Só contratam'))
    await waitFor(() => expect(people()).not.toContain('Joana da Silva'))
    expect(people()).toHaveLength(6)
    expect(screen.getAllByText('Só contrata')).toHaveLength(6)
  })

  it('detail_showsDataWithMaskedCpf', async () => {
    await openPage()
    const drawer = await openUser('Joana da Silva')
    expect(drawer).toHaveTextContent('•••.982.247-••')
    expect(drawer).not.toHaveTextContent('52998224725')
    expect(drawer).toHaveTextContent('(65) 99118-1188')
    expect(drawer).toHaveTextContent('23 serviços')
    expect(drawer).toHaveTextContent('8 serviços')
  })

  it('detail_suspended_showsReasonAndNoSuspendButton', async () => {
    await openPage()
    const drawer = await openUser('Carlos Mendes')
    expect(drawer).toHaveTextContent('Suspensa até 31/12/2026')
    expect(drawer).toHaveTextContent('Três faltas sem aviso em novembro.')
    expect(within(drawer).queryByRole('button', { name: 'Suspender' })).not.toBeInTheDocument()
  })

  it('detail_rejected_hasNoSuspendButton', async () => {
    await openPage()
    const drawer = await openUser('Renato Dias')
    expect(drawer).toHaveTextContent('A foto do documento está cortada.')
    expect(within(drawer).queryByRole('button', { name: 'Suspender' })).not.toBeInTheDocument()
  })

  it('suspend_7days_withReason_appearsInSuspensions', async () => {
    const api = createMockApi()
    const suspendUser = vi.spyOn(api, 'suspendUser')
    await openPage(api)
    const modal = await openSuspend('Joana da Silva')
    expect(within(modal).getByRole('button', { name: '7 dias' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.type(within(modal).getByLabelText('Motivo'), '  Três faltas sem aviso  ')
    await userEvent.click(confirm(modal))
    expect(await screen.findByText('Conta de Joana suspensa.')).toBeInTheDocument()
    expect(suspendUser).toHaveBeenCalledWith('u01', 7, 'Três faltas sem aviso')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(within(rowOf('Joana da Silva')).getByText('Suspensa')).toBeInTheDocument())

    await userEvent.click(screen.getByRole('link', { name: 'Suspensões' }))
    const row = (await screen.findByText('Joana da Silva')).closest('tr')
    expect(row).toHaveTextContent('Três faltas sem aviso')
    expect(row).toHaveTextContent('Lucas Faria')
  })

  it.each([['30 dias', 30], ['Sem prazo', 0]])('suspend_otherPeriod_sendsDays %s', async (label, days) => {
    const suspendUser = vi.fn(async () => null)
    await openPage(createMockApi({ suspendUser }))
    const modal = await openSuspend('Joana da Silva')
    await userEvent.click(within(modal).getByRole('button', { name: label }))
    await userEvent.type(within(modal).getByLabelText('Motivo'), 'Faltas')
    await userEvent.click(confirm(modal))
    expect(suspendUser).toHaveBeenCalledWith('u01', days, 'Faltas')
  })

  it.each([['empty', ''], ['spaces', '   ']])('suspend_blankReason_showsError %s', async (_, reason) => {
    const suspendUser = vi.fn()
    await openPage(createMockApi({ suspendUser }))
    const modal = await openSuspend('Joana da Silva')
    if (reason) await userEvent.type(within(modal).getByLabelText('Motivo'), reason)
    await userEvent.click(confirm(modal))
    expect(within(modal).getByLabelText('Motivo')).toHaveAccessibleDescription(REASON_REQUIRED)
    expect(within(modal).getByLabelText('Motivo')).toHaveFocus()
    expect(suspendUser).not.toHaveBeenCalled()
  })

  it('suspend_doubleClick_sendsOneRequest', async () => {
    const suspendUser = vi.fn(() => new Promise(() => {}))
    await openPage(createMockApi({ suspendUser }))
    const modal = await openSuspend('Joana da Silva')
    await userEvent.type(within(modal).getByLabelText('Motivo'), 'Faltas')
    await userEvent.dblClick(confirm(modal))
    expect(suspendUser).toHaveBeenCalledTimes(1)
    expect(confirm(modal)).toBeDisabled()
  })

  it('suspend_serverError_showsMessageAndKeepsText', async () => {
    const suspendUser = async () => {
      throw new ApiError(0, OFFLINE)
    }
    await openPage(createMockApi({ suspendUser }))
    const modal = await openSuspend('Joana da Silva')
    await userEvent.type(within(modal).getByLabelText('Motivo'), 'Faltas')
    await userEvent.click(confirm(modal))
    expect(await within(modal).findByText(OFFLINE)).toBeInTheDocument()
    expect(within(modal).getByLabelText('Motivo')).toHaveValue('Faltas')
    expect(confirm(modal)).toBeEnabled()
  })

  it('list_serverError_showsMessageAndRetry', async () => {
    const api = createMockApi()
    const users = api.users
    let down = true
    api.users = (query) => (down ? Promise.reject(new ApiError(0, OFFLINE)) : users(query))
    saveToken('mock-token')
    renderApp('/usuarios', api)
    expect(await screen.findByText(OFFLINE)).toBeInTheDocument()
    down = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('list_empty_showsEmptyState', async () => {
    const page = { content: [], page: { number: 0, size: 20, totalElements: 0, totalPages: 0 } }
    saveToken('mock-token')
    renderApp('/usuarios', createMockApi({ users: async () => page }))
    expect(await screen.findByText('Ninguém encontrado')).toBeInTheDocument()
  })
})
