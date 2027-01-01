import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/ApiError'
import { saveToken } from '../../auth/session'
import { createMockApi, renderApp } from '../../test/renderApp'

const OFFLINE = 'Não foi possível falar com o servidor'

async function openPage(api = createMockApi()) {
  saveToken('mock-token')
  renderApp('/denuncias', api)
  await screen.findByRole('table')
  return api
}

const tab = (name) => screen.getByRole('button', { name })
const rowOf = (name) => screen.getByText(name).closest('tr')

async function openReport(name, code, action = 'Analisar') {
  await userEvent.click(within(rowOf(name)).getByRole('button', { name: `${action} denúncia ${code}` }))
  const drawer = await screen.findByRole('dialog', { name: `Denúncia ${code}` })
  await within(drawer).findByText('Relato')
  return drawer
}

const confirm = (drawer) => within(drawer).getByRole('button', { name: 'Registrar decisão' })
const choose = (drawer, name) => userEvent.click(within(drawer).getByRole('radio', { name }))

describe('ReportsPage', () => {
  it('severeWithAutoSuspension_showsSuspendedChip', async () => {
    await openPage()
    const paulo = rowOf('Paulo Rocha')
    expect(within(paulo).getByText('Grave, suspenso')).toHaveClass('chip--er')
    expect(paulo).toHaveTextContent('Paulo Rocha, profissional')
    expect(paulo).toHaveTextContent('Ameaça ou agressão')
    expect(paulo).toHaveTextContent('S-20481')
    expect(paulo).toHaveTextContent('10/12/2026, 9h15')
    const sandra = rowOf('Sandra Melo')
    expect(within(sandra).getByText('Moderada')).toHaveClass('chip--at')
    expect(sandra).toHaveTextContent('Sandra Melo, contratante')
  })

  it('severeWithRevokedSuspension_showsOnlyGrave', async () => {
    const api = createMockApi()
    saveToken('mock-token')
    await api.revokeSuspension('s-01')
    await openPage(api)
    expect(within(rowOf('Paulo Rocha')).getByText('Grave')).toBeInTheDocument()
  })

  it('tabs_filterByStatus', async () => {
    await openPage()
    expect(tab('Abertas')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('2 denúncias')).toBeInTheDocument()
    expect(screen.queryByText('Juliano Alves')).not.toBeInTheDocument()
    await userEvent.click(tab('Encerradas'))
    expect(await screen.findByText('1 denúncia')).toBeInTheDocument()
    expect(within(rowOf('Juliano Alves')).getByText('Leve')).toBeInTheDocument()
    expect(screen.queryByText('Paulo Rocha')).not.toBeInTheDocument()
    await userEvent.click(tab('Todas'))
    expect(await screen.findByText('3 denúncias')).toBeInTheDocument()
  })

  it('detail_showsStatementHistoryAndOptions', async () => {
    await openPage()
    const drawer = await openReport('Sandra Melo', 'D-117')
    expect(drawer).toHaveTextContent('Marcos Oliveira')
    expect(drawer).toHaveTextContent('S-20377, Pintura de muro e portão')
    expect(drawer).toHaveTextContent('No local ela pediu para pintar também a garagem')
    expect(within(drawer).getByRole('heading', { name: 'Histórico de Sandra' })).toBeInTheDocument()
    expect(drawer).toHaveTextContent('1 denúncia anterior. 5 serviços, nota 3,9.')
    const options = within(drawer).getAllByRole('radio')
    expect(options).toHaveLength(3)
    for (const option of options) expect(option).not.toBeChecked()
  })

  it('detail_reportedWithoutRating_showsSemNotas', async () => {
    const api = createMockApi()
    const report = api.report
    api.report = async (id) => ({ ...(await report(id)), reportedHistory: { previousReports: 0, completedJobs: 1, rating: null } })
    await openPage(api)
    const drawer = await openReport('Paulo Rocha', 'D-118')
    expect(drawer).toHaveTextContent('Nenhuma denúncia anterior. 1 serviço, sem notas.')
  })

  it('detail_closed_showsDecisionWithoutOptions', async () => {
    await openPage()
    await userEvent.click(tab('Encerradas'))
    await screen.findByText('Juliano Alves')
    const drawer = await openReport('Juliano Alves', 'D-112', 'Ver')
    expect(drawer).toHaveTextContent('Denúncia arquivada, por Lucas Faria')
    expect(within(drawer).queryByRole('radio')).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('button', { name: 'Registrar decisão' })).not.toBeInTheDocument()
  })

  it('decide_closesReport_movesToEncerradas', async () => {
    const api = createMockApi()
    const decideReport = vi.spyOn(api, 'decideReport')
    await openPage(api)
    const drawer = await openReport('Sandra Melo', 'D-117')
    await choose(drawer, /^Advertir/)
    await userEvent.click(confirm(drawer))
    expect(await screen.findByText('Denúncia D-117 encerrada.')).toBeInTheDocument()
    expect(decideReport).toHaveBeenCalledWith('r-117', 'WARN')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Sandra Melo')).not.toBeInTheDocument())
    await userEvent.click(tab('Encerradas'))
    expect(await screen.findByText('Sandra Melo')).toBeInTheDocument()
  })

  it('decideRevoke_severe_removesSuspension', async () => {
    const api = await openPage()
    const drawer = await openReport('Paulo Rocha', 'D-118')
    await choose(drawer, /^Revogar a suspensão/)
    await userEvent.click(confirm(drawer))
    await screen.findByText('Denúncia D-118 encerrada.')
    expect((await api.suspensions()).map((s) => s.user.name)).not.toContain('Paulo Rocha')
  })

  it('decide_withoutChoice_showsError', async () => {
    const decideReport = vi.fn()
    await openPage(createMockApi({ decideReport }))
    const drawer = await openReport('Paulo Rocha', 'D-118')
    await userEvent.click(confirm(drawer))
    expect(within(drawer).getByRole('radiogroup')).toHaveAccessibleDescription('Escolha uma decisão.')
    expect(within(drawer).getAllByRole('radio')[0]).toHaveFocus()
    expect(decideReport).not.toHaveBeenCalled()
    await choose(drawer, /^Revogar a suspensão/)
    expect(within(drawer).queryByText('Escolha uma decisão.')).not.toBeInTheDocument()
  })

  it('decide_doubleClick_sendsOneRequest', async () => {
    const decideReport = vi.fn(() => new Promise(() => {}))
    await openPage(createMockApi({ decideReport }))
    const drawer = await openReport('Sandra Melo', 'D-117')
    await choose(drawer, /^Arquivar/)
    await userEvent.dblClick(confirm(drawer))
    expect(decideReport).toHaveBeenCalledTimes(1)
    expect(confirm(drawer)).toBeDisabled()
  })

  it('decide_serverError_showsMessageAndKeepsChoice', async () => {
    const decideReport = async () => {
      throw new ApiError(0, OFFLINE)
    }
    await openPage(createMockApi({ decideReport }))
    const drawer = await openReport('Sandra Melo', 'D-117')
    await choose(drawer, /^Arquivar/)
    await userEvent.click(confirm(drawer))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent(OFFLINE)
    expect(within(drawer).getByRole('radio', { name: /^Arquivar/ })).toBeChecked()
    expect(confirm(drawer)).toBeEnabled()
  })

  it('reports_serverError_showsMessageAndRetry', async () => {
    const api = createMockApi()
    const reports = api.reports
    let down = true
    api.reports = (query) => (down ? Promise.reject(new ApiError(0, OFFLINE)) : reports(query))
    saveToken('mock-token')
    renderApp('/denuncias', api)
    expect(await screen.findByText(OFFLINE)).toBeInTheDocument()
    down = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('reports_empty_showsEmptyState', async () => {
    const page = { content: [], page: { number: 0, size: 20, totalElements: 0, totalPages: 0 } }
    saveToken('mock-token')
    renderApp('/denuncias', createMockApi({ reports: async () => page }))
    expect(await screen.findByText('Nenhuma denúncia aberta')).toBeInTheDocument()
    expect(screen.getByText('Todas as denúncias foram analisadas.')).toBeInTheDocument()
  })
})
