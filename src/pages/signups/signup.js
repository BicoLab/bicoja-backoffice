// Textos dos cadastros usados na lista e na gaveta.
export const MIN_AGE = 18

export const SIGNUP_STATUS = {
  PENDING_DOCUMENTS: { label: 'Sem documentos', tone: '' },
  PENDING_REVIEW: { label: 'Em análise', tone: 'at' },
  APPROVED: { label: 'Aprovado', tone: 'ok' },
  REJECTED: { label: 'Devolvido', tone: 'er' },
  CLOSED: { label: 'Encerrado', tone: '' },
}

export const profileLabel = (user) => (user.canWork ? 'Trabalha' : 'Só contrata')
export const firstName = (user) => user.name.split(' ')[0]
