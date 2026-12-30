import { useRef, useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { Icon } from '../../ds/Icon'
import { Modal } from '../../ds/Modal'
import { firstName } from './signup'

const REASON_REQUIRED = 'Escreva o motivo. A pessoa recebe esse texto.'

export function RejectModal({ user, onClose, onRejected }) {
  const api = useApi()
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
      await api.rejectUser(user.id, reason)
      onRejected()
    } catch (failure) {
      setError(failure.fields?.reason ?? failure.message)
      setSending(false)
    }
  }

  return (
    <Modal
      open
      title="Devolver cadastro"
      icon="undo"
      tone="at"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--texto" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="devolver" className="btn btn--principal" disabled={sending} aria-busy={sending}>
            Devolver cadastro
          </button>
        </>
      }
    >
      <p>{firstName(user)} recebe o motivo, corrige e envia de novo.</p>
      <form id="devolver" onSubmit={handleSubmit} noValidate>
        <div className={error ? 'campo campo--erro' : 'campo'}>
          <label htmlFor="motivo">Motivo</label>
          <span className="campo__ctl">
            <textarea
              id="motivo"
              ref={reasonRef}
              maxLength={500}
              placeholder="Ex.: a foto do documento está cortada"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'motivo-erro' : undefined}
            />
          </span>
          {error && (
            <span className="campo__msg" id="motivo-erro">
              <Icon name="error" />
              {error}
            </span>
          )}
        </div>
      </form>
    </Modal>
  )
}
