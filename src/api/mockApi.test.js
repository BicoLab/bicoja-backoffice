import { describe, expect, it } from 'vitest'
import { ApiError } from './ApiError'
import { createFixtures } from './fixtures'
import { mockApi } from './mockApi'

const ADMIN = { email: 'admin@bicoja.dev', password: 'senha-demo-123' }

async function loggedIn() {
  let token = null
  const api = mockApi(createFixtures(), { getToken: () => token })
  token = (await api.login(ADMIN.email, ADMIN.password)).token
  return api
}

async function firstUser(api, status) {
  const page = await api.users({ status })
  return page.content[0]
}

describe('mockApi', () => {
  it('login_admin_returnsTokenAndMeIsAdmin', async () => {
    const api = await loggedIn()
    const me = await api.me()
    expect(me.admin).toBe(true)
    expect(me.name).toBe('Lucas Faria')
  })

  it('login_wrongPassword_rejectsWith401Message', async () => {
    const api = mockApi(createFixtures())
    const error = await api.login(ADMIN.email, 'outra-senha').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(401)
    expect(error.message).toBe('E-mail ou senha incorretos')
  })

  it('users_returnsContractPage', async () => {
    const api = await loggedIn()
    const page = await api.users({ status: 'PENDING_REVIEW' })
    expect(page.page).toMatchObject({ number: 0, size: 20 })
    expect(page.page.totalElements).toBe(page.content.length)
    expect(page.content.length).toBeGreaterThan(0)
    for (const u of page.content) {
      expect(u.status).toBe('PENDING_REVIEW')
      expect(Object.keys(u).sort()).toEqual(['age', 'asClient', 'asProfessional', 'canWork', 'completedJobs', 'cpf', 'createdAt', 'documentType', 'documentsSentAt', 'id', 'name', 'neighborhood', 'skills', 'status', 'suspended', 'suspension'])
    }
  })

  it('users_worksFilter', async () => {
    const api = await loggedIn()
    const workers = await api.users({ works: true })
    const clients = await api.users({ works: false })
    expect(workers.content.every((u) => u.canWork)).toBe(true)
    expect(clients.content.every((u) => !u.canWork)).toBe(true)
  })

  it('approveUser_changesStatusToApproved', async () => {
    const api = await loggedIn()
    const pending = await firstUser(api, 'PENDING_REVIEW')
    await api.approveUser(pending.id)
    expect((await api.user(pending.id)).status).toBe('APPROVED')
  })

  it('approveUser_notPending_rejectsWith409', async () => {
    const api = await loggedIn()
    const approved = await firstUser(api, 'APPROVED')
    const error = await api.approveUser(approved.id).catch((e) => e)
    expect(error.status).toBe(409)
    expect(error.message).toBe('Este cadastro não está aguardando conferência')
  })

  it('rejectUser_blankReason_rejectsWith400', async () => {
    const api = await loggedIn()
    const pending = await firstUser(api, 'PENDING_REVIEW')
    const error = await api.rejectUser(pending.id, '   ').catch((e) => e)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Escreva o motivo. A pessoa recebe esse texto.')
    expect((await api.user(pending.id)).status).toBe('PENDING_REVIEW')
  })

  it('rejectUser_withReason_storesReason', async () => {
    const api = await loggedIn()
    const pending = await firstUser(api, 'PENDING_REVIEW')
    await api.rejectUser(pending.id, '  A selfie está escura.  ')
    const user = await api.user(pending.id)
    expect(user.status).toBe('REJECTED')
    expect(user.rejectionReason).toBe('A selfie está escura.')
  })

  it('suspendUser_addsSuspension_andRevokeRemovesIt', async () => {
    const api = await loggedIn()
    const user = await firstUser(api, 'APPROVED')
    const before = (await api.suspensions()).length
    await api.suspendUser(user.id, 7, 'Três faltas sem aviso')
    const list = await api.suspensions()
    expect(list).toHaveLength(before + 1)
    const created = list.find((s) => s.user.id === user.id)
    expect(created).toMatchObject({ reason: 'Três faltas sem aviso', origin: 'ADMIN', createdBy: { name: 'Lucas Faria' } })
    expect((await api.user(user.id)).suspension).not.toBeNull()
    await api.revokeSuspension(created.id)
    expect(await api.suspensions()).toHaveLength(before)
  })

  it('revokeSuspension_automatic_keepsReportOpenWithoutSuspension', async () => {
    const api = await loggedIn()
    const automatic = (await api.suspensions()).find((s) => s.origin === 'AUTOMATIC')
    await api.revokeSuspension(automatic.id)
    expect(await api.report('r-118')).toMatchObject({ status: 'OPEN', automaticSuspension: false })
    expect((await api.pending()).automaticSuspensionsAwaitingDecision).toHaveLength(0)
  })

  it('decideReport_closesReport', async () => {
    const api = await loggedIn()
    const open = (await api.reports({ status: 'OPEN' })).content
    const moderate = open.find((r) => r.severity === 'MODERATE')
    await api.decideReport(moderate.id, 'WARN')
    const report = await api.report(moderate.id)
    expect(report.status).toBe('CLOSED')
    expect(report.decision).toBe('WARN')
    expect((await api.reports({ status: 'OPEN' })).content.map((r) => r.id)).not.toContain(moderate.id)
  })

  it('decideReport_incompatibleDecision_rejectsWith400', async () => {
    const api = await loggedIn()
    const severe = (await api.reports({ status: 'OPEN' })).content.find((r) => r.severity === 'SEVERE')
    const error = await api.decideReport(severe.id, 'WARN').catch((e) => e)
    expect(error.status).toBe(400)
  })

  it('pending_summarizesOpenItems', async () => {
    const api = await loggedIn()
    const pending = await api.pending()
    expect(pending.signUpsToReview).toBe((await api.users({ status: 'PENDING_REVIEW' })).page.totalElements)
    expect(pending.automaticSuspensionsAwaitingDecision).toHaveLength(1)
    expect(pending.automaticSuspensionsAwaitingDecision[0].user.name).toBe('Paulo Rocha')
  })

  it('decideDispute_releases_completesJobAndPayment', async () => {
    const api = await loggedIn()
    const dispute = (await api.disputes({ status: 'OPEN' })).content[0]
    await api.decideDispute(dispute.id, 'RELEASE', 'O relato não se confirmou.')
    const job = await api.job(dispute.jobId)
    expect(job.dispute).toMatchObject({ status: 'RESOLVED', decision: 'RELEASE' })
    expect(job.status).toBe('COMPLETED')
    expect(job.payment.status).toBe('RELEASED')
  })

  it('fileUrl_missingFile_rejectsWith403', async () => {
    const api = await loggedIn()
    await expect(api.fileUrl('documentos/joana-rg.jpg')).resolves.toMatch(/^data:image\/svg\+xml/)
    const error = await api.fileUrl('documentos/apagado.jpg').catch((e) => e)
    expect(error.status).toBe(403)
  })

  it('adminCalls_withoutSession_rejectWith401', async () => {
    const api = mockApi(createFixtures(), { getToken: () => null })
    const error = await api.pending().catch((e) => e)
    expect(error.status).toBe(401)
  })
})
