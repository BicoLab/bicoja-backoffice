import { stars } from '../../format'

// Textos das denúncias usados na lista e na gaveta. Motivos e gravidades do API.md.
export const REASONS = {
  THREAT: 'Ameaça ou agressão',
  HARASSMENT: 'Assédio',
  THEFT_OR_DAMAGE: 'Furto ou dano de propósito',
  OFF_LISTING_WORK: 'Pediu serviço fora do anúncio',
  OFF_APP_PAYMENT: 'Pediu pagamento por fora do app',
  NO_SHOW: 'Faltou sem avisar',
  LATE: 'Atraso',
  LAST_MINUTE_CHANGE: 'Mudou o horário em cima da hora',
  OTHER: 'Outro',
}

export const SEVERITIES = {
  SEVERE: { label: 'Grave', tone: 'er' },
  MODERATE: { label: 'Moderada', tone: 'at' },
  MINOR: { label: 'Leve', tone: '' },
}

export const ROLES = { PROFESSIONAL: 'profissional', CLIENT: 'contratante' }

// Como a decisão aparece depois de tomada.
export const OUTCOMES = {
  CLOSE_ACCOUNT: 'Conta encerrada',
  SUSPEND_30_DAYS: 'Conta suspensa por 30 dias',
  REVOKE: 'Suspensão revogada',
  WARN: 'Pessoa advertida',
  SUSPEND_7_DAYS: 'Conta suspensa por 7 dias',
  ARCHIVE: 'Denúncia arquivada',
}

export const isOpen = (report) => report.status === 'OPEN'

export const isSuspended = (report) => isOpen(report) && report.automaticSuspension

export function historyText({ previousReports, completedJobs, rating }) {
  const reports = previousReports ? `${previousReports} ${previousReports === 1 ? 'denúncia anterior' : 'denúncias anteriores'}` : 'Nenhuma denúncia anterior'
  const jobs = `${completedJobs} ${completedJobs === 1 ? 'serviço' : 'serviços'}`
  return `${reports}. ${jobs}, ${rating ? `nota ${stars(rating)}` : 'sem notas'}.`
}
