import { describe, expect, it } from 'vitest'
import { decisionsFor } from './decisions'

describe('decisionsFor', () => {
  it('severe_offersCloseSuspend30Revoke', () => {
    expect(decisionsFor('SEVERE')).toEqual([
      { value: 'CLOSE_ACCOUNT', label: 'Manter a suspensão e encerrar a conta', help: 'A pessoa não pode criar outra conta com o mesmo CPF' },
      { value: 'SUSPEND_30_DAYS', label: 'Manter a suspensão por 30 dias' },
      { value: 'REVOKE', label: 'Revogar a suspensão', help: 'A denúncia não se confirmou' },
    ])
  })

  it.each(['MODERATE', 'MINOR'])('moderate_offersWarnSuspend7Archive %s', (severity) => {
    expect(decisionsFor(severity)).toEqual([
      { value: 'WARN', label: 'Advertir', help: 'A pessoa recebe um aviso e a denúncia fica no histórico' },
      { value: 'SUSPEND_7_DAYS', label: 'Suspender por 7 dias' },
      { value: 'ARCHIVE', label: 'Arquivar', help: 'A denúncia não se confirmou' },
    ])
  })
})
