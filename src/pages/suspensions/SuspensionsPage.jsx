import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { EmptyState } from '../../ds/EmptyState'
import { Icon } from '../../ds/Icon'
import { LoadError } from '../../ds/LoadError'
import { Modal } from '../../ds/Modal'
import { Person } from '../../ds/Person'
import { useToast } from '../../ds/Toast'
import { date, firstName } from '../../format'

const isAutomatic = (suspension) => suspension.origin === 'AUTOMATIC'

function endLabel(suspension) {
  if (suspension.endsAt) return date(suspension.endsAt)
  return isAutomatic(suspension) ? 'Até a análise' : 'Sem prazo'
}

const authorLabel = (suspension) => (isAutomatic(suspension) ? 'Automática' : (suspension.createdBy?.name ?? 'Equipe'))

function RevokeModal({ suspension, onClose, onRevoked }) {
  const api = useApi()
  const [failure, setFailure] = useState(null)
  const [sending, setSending] = useState(false)

  async function revoke() {
    setFailure(null)
    setSending(true)
    try {
      await api.revokeSuspension(suspension.id)
      onRevoked()
    } catch (problem) {
      setFailure(problem.message)
      setSending(false)
    }
  }

  return (
    <Modal
      open
      title={`Revogar a suspensão de ${firstName(suspension.user.name)}?`}
      icon="lock_open"
      tone="ok"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--texto" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn--principal" disabled={sending} aria-busy={sending} onClick={revoke}>
            Revogar
          </button>
        </>
      }
    >
      <p>A conta volta a contratar e trabalhar na hora.</p>
      {failure && (
        <div className="alerta alerta--er" role="alert">
          <Icon name="error" />
          <div className="alerta__tx">{failure}</div>
        </div>
      )}
    </Modal>
  )
}

function SuspensionsTable({ suspensions, onRevoke }) {
  if (!suspensions.length) {
    return <EmptyState icon="task_alt" title="Nenhuma conta suspensa" text="Quando a equipe ou o sistema suspender alguém, aparece aqui." />
  }
  return (
    <div className="tabela-caixa">
      <table className="tabela tabela--empilha">
        <thead>
          <tr>
            <th>Pessoa</th>
            <th>Motivo</th>
            <th>Desde</th>
            <th>Até</th>
            <th>Quem suspendeu</th>
            <th aria-label="Ação" />
          </tr>
        </thead>
        <tbody>
          {suspensions.map((suspension) => (
            <tr key={suspension.id}>
              <td data-label="">
                <Person name={suspension.user.name} />
              </td>
              <td data-label="Motivo">{suspension.reason}</td>
              <td data-label="Desde" className="sem-quebra">
                {date(suspension.startsAt)}
              </td>
              <td data-label="Até" className="sem-quebra">
                {endLabel(suspension)}
              </td>
              <td data-label="Quem suspendeu">{authorLabel(suspension)}</td>
              <td data-label="" className="dir">
                <button
                  type="button"
                  className="btn btn--secundario btn--peq"
                  aria-label={`Revogar a suspensão de ${suspension.user.name}`}
                  onClick={() => onRevoke(suspension)}
                >
                  Revogar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SuspensionsPage() {
  const api = useApi()
  const toast = useToast()
  const list = useAsync(() => api.suspensions(), [api])
  const [revoking, setRevoking] = useState(null)

  function handleRevoked() {
    toast.show(`Suspensão de ${firstName(revoking.user.name)} revogada.`, 'ok')
    setRevoking(null)
    list.reload()
  }

  return (
    <>
      <div className="adm-titulo">
        <div>
          <h1>Suspensões</h1>
          <p>Contas que não podem contratar nem trabalhar até a data indicada.</p>
        </div>
      </div>
      {list.error && <LoadError error={list.error} loading={list.loading} onRetry={list.reload} />}
      {!list.data && !list.error && <p className="sec-tx">Carregando…</p>}
      {list.data && <SuspensionsTable suspensions={list.data} onRevoke={setRevoking} />}
      {revoking && <RevokeModal suspension={revoking} onClose={() => setRevoking(null)} onRevoked={handleRevoked} />}
    </>
  )
}
