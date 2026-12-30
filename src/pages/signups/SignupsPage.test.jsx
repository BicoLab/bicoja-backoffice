import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/ApiError'
import { saveToken } from '../../auth/session'
import { createMockApi, renderApp } from '../../test/renderApp'

const REASON_REQUIRED = 'Escreva o motivo. A pessoa recebe esse texto.'

async function openPage(api = createMockApi()) {
  saveToken('mock-token')
  renderApp('/cadastros', api)
  await screen.findByRole('table')
  return api
}

const tab = (name) => screen.getByRole('button', { name })
const people = () => screen.getAllByRole('row').slice(1).map((row) => row.querySelector('.pessoa b').textContent)

async function openSignup(name) {
  const row = screen.getByText(name).closest('tr')
  await userEvent.click(within(row).getByRole('button'))
  const drawer = await screen.findByRole('dialog', { name: 'Verificar cadastro' })
  await within(drawer).findByText('CPF')
  return drawer
}

async function openReject(name, reason) {
  const drawer = await openSignup(name)
  await userEvent.click(within(drawer).getByRole('button', { name: 'Devolver' }))
  const modal = screen.getByRole('dialog', { name: 'Devolver cadastro' })
  if (reason) await userEvent.type(within(modal).getByLabelText('Motivo'), reason)
  await userEvent.click(within(modal).getByRole('button', { name: 'Devolver cadastro' }))
  return modal
}

describe('SignupsPage', () => {
  it('tabs_showCountOfEachStatus', async () => {
    await openPage()
    expect(await screen.findByRole('button', { name: 'Todos 17' })).toHaveAttribute('aria-pressed', 'true')
    expect(tab('Em análise 4')).toBeInTheDocument()
    expect(tab('Aprovados 12')).toBeInTheDocument()
    expect(tab('Devolvidos 1')).toBeInTheDocument()
  })

  it('tab_emAnalise_listsOnlyPendingReview', async () => {
    await openPage()
    await userEvent.click(tab(/^Em análise/))
    await waitFor(() => expect(people()).toEqual(['Tiago Ramos', 'Bruna Costa', 'Edson Lima', 'Ana Paula Nunes']))
    const row = screen.getByText('Bruna Costa').closest('tr')
    expect(row).toHaveTextContent('Duque de Caxias')
    expect(row).toHaveTextContent('Só contrata')
    expect(row).toHaveTextContent('CNH e selfie')
    expect(row).toHaveTextContent('10/12/2026, 3h20')
    expect(row).toHaveTextContent('Em análise')
  })

  it('detail_showsAgeAndBothPhotos', async () => {
    await openPage()
    const drawer = await openSignup('Tiago Ramos')
    expect(drawer).toHaveTextContent('12/04/1994, 32 anos')
    expect(drawer).toHaveTextContent('•••.238.605-••')
    expect(drawer).not.toHaveTextContent('47123860507')
    expect(drawer).toHaveTextContent('Rua do Planalto, 100')
    expect(await within(drawer).findByRole('img', { name: 'Foto do RG de Tiago Ramos' })).toHaveAttribute('src')
    expect(await within(drawer).findByRole('img', { name: 'Selfie de Tiago Ramos' })).toHaveAttribute('src')
  })

  it('detail_documentFails_showsPlaceholder', async () => {
    await openPage()
    const drawer = await openSignup('Edson Lima')
    expect(await within(drawer).findByText('Não foi possível carregar a imagem')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Aprovar' })).toBeEnabled()
    expect(within(drawer).getByRole('button', { name: 'Devolver' })).toBeEnabled()
  })

  it('detail_underage_cannotBeApproved', async () => {
    await openPage()
    const drawer = await openSignup('Ana Paula Nunes')
    expect(drawer).toHaveTextContent('Menor de 18 anos')
    expect(within(drawer).queryByRole('button', { name: 'Aprovar' })).not.toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Devolver' })).toBeEnabled()
  })

  it('detail_alreadyReviewed_hasNoDecisionButtons', async () => {
    await openPage()
    const drawer = await openSignup('Renato Dias')
    expect(drawer).toHaveTextContent('A foto do documento está cortada.')
    expect(within(drawer).queryByRole('button', { name: 'Aprovar' })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('button', { name: 'Devolver' })).not.toBeInTheDocument()
  })

  it('approve_movesUserToApproved_andShowsToast', async () => {
    await openPage()
    const drawer = await openSignup('Tiago Ramos')
    await userEvent.click(within(drawer).getByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByText('Cadastro de Tiago aprovado.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Em análise 3' })).toBeInTheDocument()
    await userEvent.click(tab('Aprovados 13'))
    await waitFor(() => expect(people()).toHaveLength(13))
    expect(people()).toContain('Tiago Ramos')
  })

  it('approve_doubleClick_sendsOneRequest', async () => {
    const approveUser = vi.fn(() => new Promise(() => {}))
    await openPage(createMockApi({ approveUser }))
    const drawer = await openSignup('Tiago Ramos')
    await userEvent.dblClick(within(drawer).getByRole('button', { name: 'Aprovar' }))
    expect(approveUser).toHaveBeenCalledTimes(1)
    expect(within(drawer).getByRole('button', { name: 'Aprovar' })).toBeDisabled()
    expect(within(drawer).getByRole('button', { name: 'Devolver' })).toBeDisabled()
  })

  it('approve_fails_showsMessageAndAllowsRetry', async () => {
    const approveUser = async () => {
      throw new ApiError(409, 'Este cadastro não está aguardando conferência')
    }
    await openPage(createMockApi({ approveUser }))
    const drawer = await openSignup('Tiago Ramos')
    await userEvent.click(within(drawer).getByRole('button', { name: 'Aprovar' }))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent('Este cadastro não está aguardando conferência')
    expect(within(drawer).getByRole('button', { name: 'Aprovar' })).toBeEnabled()
  })

  it.each([['empty', ''], ['spaces', '   ']])('reject_blankReason_showsError %s', async (_, reason) => {
    const rejectUser = vi.fn()
    await openPage(createMockApi({ rejectUser }))
    const modal = await openReject('Tiago Ramos', reason)
    expect(within(modal).getByLabelText('Motivo')).toHaveAccessibleDescription(REASON_REQUIRED)
    expect(within(modal).getByLabelText('Motivo')).toHaveFocus()
    expect(rejectUser).not.toHaveBeenCalled()
  })

  it('reject_withReason_movesToDevolvidos', async () => {
    const api = await openPage()
    await openReject('Tiago Ramos', '  A selfie está escura.  ')
    expect(await screen.findByText(/^Cadastro de Tiago devolvido\./)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: 'Devolvidos 2' }))
    await waitFor(() => expect(people()).toEqual(['Tiago Ramos', 'Renato Dias']))
    expect((await api.user('u13')).rejectionReason).toBe('A selfie está escura.')
  })

  it('reject_serverError_showsMessageAndKeepsText', async () => {
    const rejectUser = async () => {
      throw new ApiError(0, 'Não foi possível falar com o servidor')
    }
    await openPage(createMockApi({ rejectUser }))
    const modal = await openReject('Tiago Ramos', 'A selfie está escura.')
    expect(await within(modal).findByText('Não foi possível falar com o servidor')).toBeInTheDocument()
    expect(within(modal).getByLabelText('Motivo')).toHaveValue('A selfie está escura.')
  })

  it('list_serverError_showsMessageAndRetry', async () => {
    const api = createMockApi()
    const users = api.users
    let down = true
    api.users = (query) => (down ? Promise.reject(new ApiError(0, 'Não foi possível falar com o servidor')) : users(query))
    saveToken('mock-token')
    renderApp('/cadastros', api)
    expect(await screen.findByText('Não foi possível falar com o servidor')).toBeInTheDocument()
    down = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Todos 17' })).toBeInTheDocument()
  })

  it('list_empty_showsEmptyState', async () => {
    const page = { content: [], page: { number: 0, size: 20, totalElements: 0, totalPages: 0 } }
    saveToken('mock-token')
    renderApp('/cadastros', createMockApi({ users: async () => page }))
    expect(await screen.findByText('Nenhum cadastro encontrado')).toBeInTheDocument()
  })

  it('list_secondPage_requestsNextPage', async () => {
    const api = createMockApi()
    const original = api.users
    api.users = vi.fn(async (query) => {
      const result = await original({ ...query, page: 0 })
      return { ...result, page: { ...result.page, number: query.page ?? 0, totalPages: 2 } }
    })
    await openPage(api)
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument()
    expect(api.users).toHaveBeenCalledWith({ status: undefined, page: 1 })
    await userEvent.click(tab(/^Devolvidos/))
    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument()
  })
})
