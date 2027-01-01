// Decisões aceitas pelo servidor conforme a gravidade (DESIGN.md, 5.6). Textos de painel-admin.html.
const SEVERE = [
  { value: 'CLOSE_ACCOUNT', label: 'Manter a suspensão e encerrar a conta', help: 'A pessoa não pode criar outra conta com o mesmo CPF' },
  { value: 'SUSPEND_30_DAYS', label: 'Manter a suspensão por 30 dias' },
  { value: 'REVOKE', label: 'Revogar a suspensão', help: 'A denúncia não se confirmou' },
]

const OTHERS = [
  { value: 'WARN', label: 'Advertir', help: 'A pessoa recebe um aviso e a denúncia fica no histórico' },
  { value: 'SUSPEND_7_DAYS', label: 'Suspender por 7 dias' },
  { value: 'ARCHIVE', label: 'Arquivar', help: 'A denúncia não se confirmou' },
]

export const decisionsFor = (severity) => (severity === 'SEVERE' ? SEVERE : OTHERS)
