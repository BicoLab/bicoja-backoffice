import { ApiError } from './ApiError'

const PAGE_SIZE = 20
const REASON_REQUIRED = 'Escreva o motivo. A pessoa recebe esse texto.'
const IN_PROGRESS_ANY = ['IN_PROGRESS', 'AWAITING_CONFIRMATION', 'DISPUTED']
const COMMISSION_RATE = 0.05

// Decisões aceitas por gravidade (DESIGN.md, 5.6).
const REPORT_DECISIONS = {
  SEVERE: ['SUSPEND_30_DAYS', 'CLOSE_ACCOUNT', 'REVOKE'],
  MODERATE: ['WARN', 'SUSPEND_7_DAYS', 'ARCHIVE'],
  MINOR: ['WARN', 'SUSPEND_7_DAYS', 'ARCHIVE'],
}

const DAY_MS = 24 * 60 * 60 * 1000

function paginate(list, page = 0) {
  const start = page * PAGE_SIZE
  return {
    content: list.slice(start, start + PAGE_SIZE),
    page: { number: page, size: PAGE_SIZE, totalElements: list.length, totalPages: Math.max(1, Math.ceil(list.length / PAGE_SIZE)) },
  }
}

function placeholderImage(key) {
  const label = key.split('/').pop().replace(/&/g, 'e').replace(/</g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#e9e4da"/><text x="320" y="215" font-family="sans-serif" font-size="24" text-anchor="middle" fill="#5b564c">${label}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// O `api` simulado: mesmas funções do httpApi, estado em memória e as mesmas mensagens de erro do contrato.
export function mockApi(state, { getToken = () => 'mock-token' } = {}) {
  const adminName = state.admin.name

  const guard = () => {
    if (!getToken()) throw new ApiError(401, 'Sua sessão terminou. Entre de novo.')
  }
  const notFound = () => new ApiError(404, 'Não encontrado')
  const find = (list, id) => {
    const item = list.find((x) => x.id === id)
    if (!item) throw notFound()
    return item
  }
  const ref = (user) => ({ id: user.id, name: user.name })
  const cleanReason = (reason) => {
    const text = (reason ?? '').trim()
    if (!text) throw new ApiError(400, REASON_REQUIRED, { reason: REASON_REQUIRED })
    return text
  }
  const suspensionOf = (userId) => state.suspensions.find((s) => s.user.id === userId) ?? null
  const suspensionView = (userId) => {
    const s = suspensionOf(userId)
    return s ? { reason: s.reason, endsAt: s.endsAt } : null
  }
  const canWork = (user) => user.skills.length > 0

  const userSummary = (u) => ({
    id: u.id,
    name: u.name,
    cpf: u.cpf,
    status: u.status,
    age: state.ageOn(u.birthDate, state.today),
    canWork: canWork(u),
    neighborhood: u.address.neighborhood,
    createdAt: u.createdAt,
    documentsSentAt: u.documentsSentAt,
    documentType: u.documents.find((d) => d.type !== 'SELFIE')?.type ?? null,
    skills: u.skills,
    asProfessional: u.asProfessional,
    asClient: u.asClient,
    completedJobs: u.asProfessional.completedJobs + u.asClient.completedJobs,
    suspended: Boolean(suspensionOf(u.id)),
    suspension: suspensionView(u.id),
  })
  const userDetail = (u) => ({
    id: u.id,
    name: u.name,
    cpf: u.cpf,
    birthDate: u.birthDate,
    age: state.ageOn(u.birthDate, state.today),
    phone: u.phone,
    email: u.email,
    address: u.address,
    status: u.status,
    rejectionReason: u.rejectionReason,
    canWork: canWork(u),
    skills: u.skills,
    createdAt: u.createdAt,
    documents: u.documents,
    asProfessional: u.asProfessional,
    asClient: u.asClient,
    suspension: suspensionView(u.id),
  })

  const reportSummary = (r) => ({
    id: r.id, code: r.code, reported: r.reported, reporter: r.reporter, reason: r.reason, severity: r.severity,
    jobId: r.jobId, jobCode: r.jobCode, jobTitle: r.jobTitle, createdAt: r.createdAt, status: r.status, automaticSuspension: r.automaticSuspension,
  })
  const disputeView = (d) => ({ ...d })
  const jobSummary = (j) => ({
    id: j.id, code: j.code, title: j.title, category: j.category.name, neighborhood: j.neighborhood, status: j.status,
    clientName: j.client.name, professionalName: j.hiredProfessional?.name ?? null, applicantsCount: j.applicantsCount, price: j.price, startsAt: j.startsAt,
  })
  const jobDetail = (j) => {
    const detail = { ...j }
    const dispute = state.disputes.find((d) => d.jobId === j.id)
    return { ...detail, dispute: dispute ? { id: dispute.id, reason: dispute.reason, description: dispute.description, professionalResponse: dispute.professionalResponse, status: dispute.status, decision: dispute.decision } : null }
  }

  function addSuspension(user, days, reason, extra = {}) {
    state.suspensions = state.suspensions.filter((s) => s.user.id !== user.id)
    const now = new Date()
    state.suspensions.push({
      id: `s-${Date.now()}-${state.suspensions.length}`,
      user: ref(user),
      reason,
      startsAt: now.toISOString(),
      endsAt: days > 0 ? new Date(now.getTime() + days * DAY_MS).toISOString() : null,
      origin: 'ADMIN',
      createdBy: { name: adminName },
      reportId: null,
      ...extra,
    })
  }

  function recordPayment(job, type, amount, commission, status, userRef) {
    state.payments.unshift({ at: new Date().toISOString(), type, jobId: job.id, jobCode: job.code, user: userRef, amount, commission, status })
  }

  return {
    async login(email, password) {
      if (email !== state.admin.email || password !== state.password) throw new ApiError(401, 'E-mail ou senha incorretos')
      return { token: 'mock-token' }
    },
    async me() {
      guard()
      return { ...state.admin }
    },
    async pending() {
      guard()
      const open = state.reports.filter((r) => r.status === 'OPEN')
      return {
        signUpsToReview: state.users.filter((u) => u.status === 'PENDING_REVIEW').length,
        openSevereReports: open.filter((r) => r.severity === 'SEVERE').length,
        openReports: open.length,
        openDisputes: state.disputes.filter((d) => d.status === 'OPEN').length,
        automaticSuspensionsAwaitingDecision: open
          .filter((r) => r.automaticSuspension)
          .map((r) => ({ reportId: r.id, reportCode: r.code, user: ref(state.users.find((u) => u.id === r.reported.id)), reason: r.reason, since: r.createdAt })),
      }
    },
    async users({ status, works, page } = {}) {
      guard()
      const list = state.users
        .filter((u) => !status || u.status === status)
        .filter((u) => works === undefined || works === null || canWork(u) === works)
      return paginate(list.map(userSummary), page)
    },
    async user(id) {
      guard()
      return userDetail(find(state.users, id))
    },
    async approveUser(id) {
      guard()
      const user = find(state.users, id)
      if (user.status !== 'PENDING_REVIEW') throw new ApiError(409, 'Este cadastro não está aguardando conferência')
      user.status = 'APPROVED'
      user.rejectionReason = null
      return null
    },
    async rejectUser(id, reason) {
      guard()
      const user = find(state.users, id)
      const text = cleanReason(reason)
      if (user.status !== 'PENDING_REVIEW') throw new ApiError(409, 'Este cadastro não está aguardando conferência')
      user.status = 'REJECTED'
      user.rejectionReason = text
      return null
    },
    async suspendUser(id, days, reason) {
      guard()
      const user = find(state.users, id)
      addSuspension(user, days, cleanReason(reason))
      return null
    },
    async suspensions() {
      guard()
      return state.suspensions.map((s) => ({ id: s.id, user: s.user, reason: s.reason, startsAt: s.startsAt, endsAt: s.endsAt, origin: s.origin, createdBy: s.createdBy }))
    },
    async revokeSuspension(id) {
      guard()
      const { reportId } = find(state.suspensions, id)
      // A denúncia que gerou a suspensão continua aberta, mas o denunciado já não está suspenso.
      if (reportId) find(state.reports, reportId).automaticSuspension = false
      state.suspensions = state.suspensions.filter((s) => s.id !== id)
      return null
    },
    async reports({ status, page } = {}) {
      guard()
      return paginate(state.reports.filter((r) => !status || r.status === status).map(reportSummary), page)
    },
    async report(id) {
      guard()
      const r = find(state.reports, id)
      return { ...reportSummary(r), description: r.description, reportedHistory: r.reportedHistory, decision: r.decision, decidedBy: r.decidedBy }
    },
    async decideReport(id, decision) {
      guard()
      const report = find(state.reports, id)
      if (report.status !== 'OPEN') throw new ApiError(409, 'Esta denúncia já foi decidida')
      if (!REPORT_DECISIONS[report.severity].includes(decision)) {
        throw new ApiError(400, 'Esta decisão não vale para a gravidade da denúncia', { decision: 'Decisão incompatível' })
      }
      const user = find(state.users, report.reported.id)
      if (decision === 'SUSPEND_7_DAYS') addSuspension(user, 7, `Denúncia ${report.code}: suspensão de 7 dias.`)
      if (decision === 'SUSPEND_30_DAYS') addSuspension(user, 30, `Denúncia ${report.code}: suspensão de 30 dias.`, { reportId: report.id })
      if (decision === 'REVOKE') state.suspensions = state.suspensions.filter((s) => s.reportId !== report.id)
      if (decision === 'CLOSE_ACCOUNT') {
        state.suspensions = state.suspensions.filter((s) => s.user.id !== user.id)
        user.status = 'CLOSED'
      }
      report.status = 'CLOSED'
      report.decision = decision
      report.decidedBy = { name: adminName }
      report.automaticSuspension = false
      return null
    },
    async disputes({ status, page } = {}) {
      guard()
      return paginate(state.disputes.filter((d) => !status || d.status === status).map(disputeView), page)
    },
    async decideDispute(id, decision) {
      guard()
      const dispute = find(state.disputes, id)
      if (dispute.status !== 'OPEN') throw new ApiError(409, 'Esta contestação já foi decidida')
      if (decision !== 'RELEASE' && decision !== 'REFUND') throw new ApiError(400, 'Escolha liberar o pagamento ou devolver ao contratante', { decision: 'Obrigatório' })
      const job = state.jobs.find((j) => j.id === dispute.jobId)
      dispute.status = 'RESOLVED'
      dispute.decision = decision
      if (decision === 'RELEASE') {
        const commission = Math.round(job.price * COMMISSION_RATE * 100) / 100
        job.status = 'COMPLETED'
        job.payment = { ...job.payment, status: 'RELEASED', commission, net: job.price - commission }
        recordPayment(job, 'RELEASED', job.price - commission, commission, 'RELEASED', job.hiredProfessional)
      } else {
        job.status = 'CANCELED'
        job.payment = { ...job.payment, status: 'REFUNDED', commission: 0, net: job.price }
        recordPayment(job, 'REFUND', job.price, null, 'REFUNDED', job.client)
      }
      return null
    },
    async jobs({ status, page } = {}) {
      guard()
      const wanted = status === 'IN_PROGRESS_ANY' ? IN_PROGRESS_ANY : status ? [status] : null
      return paginate(state.jobs.filter((j) => !wanted || wanted.includes(j.status)).map(jobSummary), page)
    },
    async job(id) {
      guard()
      return jobDetail(find(state.jobs, id))
    },
    async payments({ type, page } = {}) {
      guard()
      const sum = (kind, field = 'amount') => state.payments.filter((p) => p.type === kind).reduce((total, p) => total + (p[field] ?? 0), 0)
      const rows = state.payments.filter((p) => !type || p.type === type.toUpperCase())
      return {
        ...paginate(rows, page),
        totals: { held: sum('HELD'), released: sum('RELEASED'), refunded: sum('REFUND'), withdrawn: sum('WITHDRAWAL'), commission: sum('RELEASED', 'commission') },
      }
    },
    async fileUrl(key) {
      guard()
      const exists = state.users.some((u) => u.documents.some((d) => d.fileKey === key))
      if (!exists || state.missingFiles.includes(key)) throw new ApiError(403, 'Não foi possível carregar o arquivo')
      return placeholderImage(key)
    },
  }
}
