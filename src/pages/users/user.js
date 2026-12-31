// Situação da conta na tela Usuários. A suspensão vale mais que a situação do cadastro.
const STATUS = {
  PENDING_DOCUMENTS: { label: 'Sem documentos', tone: '' },
  PENDING_REVIEW: { label: 'Em análise', tone: 'at' },
  APPROVED: { label: 'Ativa', tone: 'ok' },
  REJECTED: { label: 'Devolvido', tone: 'er' },
  CLOSED: { label: 'Encerrada', tone: '' },
}

export const userStatus = (user) => (user.suspension ? { label: 'Suspensa', tone: 'er' } : STATUS[user.status])

// Só quem consegue usar o app pode ser suspenso; contas em análise já usam (DESIGN.md, 5.6).
export const canSuspend = (user) => !user.suspension && ['PENDING_REVIEW', 'APPROVED'].includes(user.status)
