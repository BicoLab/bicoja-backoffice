import { useRef, useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { Modal } from '../../ds/Modal'
import { REASON_REQUIRED, ReasonField } from '../../ds/ReasonField'

// Prazos aceitos pelo servidor; 0 é sem prazo.
const PERIODS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 0, label: 'Sem prazo' },
]

export function SuspendModal({ user, onClose, onSuspended }) {
  const api = useApi()
  const [days, setDays] = useState(7)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const reasonRef = useRef(null)

  async function handleSubmit(event) {
    event.preventDefault()
    const reason = reasonRef.current.value.trim()
    if (!reason) {
      setError(REASON_REQUIRED)
      return reasonRef.current.focus()
    }
    setError(null)
    setSending(true)
    try {
      await api.suspendUser(user.id, days, reason)
      onSuspended()
    } catch (failure) {
      setError(failure.fields?.reason ?? failure.message)
      setSending(false)
    }
  }

  return (
    <Modal
      open
      title={`Suspender ${user.name}?`}
      icon="block"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--texto" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="suspender" className="btn btn--perigo" disabled={sending} aria-busy={sending}>
            Suspender
          </button>
        </>
      }
    >
      <p>Enquanto estiver suspensa, a pessoa não contrata nem trabalha.</p>
      <form id="suspender" className="form-modal" onSubmit={handleSubmit} noValidate>
        <div className="campo">
          <span className="campo__rotulo" id="prazo">
            Por quanto tempo?
          </span>
          <div className="seg" role="group" aria-labelledby="prazo">
            {PERIODS.map((period) => (
              <button key={period.days} type="button" aria-pressed={period.days === days} onClick={() => setDays(period.days)}>
                {period.label}
              </button>
            ))}
          </div>
        </div>
        <ReasonField inputRef={reasonRef} error={error} placeholder="Ex.: três faltas sem aviso" />
      </form>
    </Modal>
  )
}
