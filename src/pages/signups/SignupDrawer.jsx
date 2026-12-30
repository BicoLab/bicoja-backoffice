import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { AuthImage } from '../../ds/AuthImage'
import { Chip } from '../../ds/Chip'
import { Drawer } from '../../ds/Drawer'
import { EmptyState } from '../../ds/EmptyState'
import { Icon } from '../../ds/Icon'
import { useToast } from '../../ds/Toast'
import { cpfMasked, date, initials, phone } from '../../format'
import { RejectModal } from './RejectModal'
import { MIN_AGE, SIGNUP_STATUS, firstName, profileLabel } from './signup'

function Photo({ document, label }) {
  if (!document) return <div className="doc-img">{label} não enviado</div>
  return <AuthImage key={document.fileKey} fileKey={document.fileKey} alt={label} />
}

function Address({ address }) {
  const { street, number, complement, neighborhood, city, state, cep } = address
  return (
    <span>
      {[street, number, complement].filter(Boolean).join(', ')}
      <br />
      {neighborhood}, {city}, {state}
      <br />
      CEP {cep}
    </span>
  )
}

function Row({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function SignupDetail({ user }) {
  const idDocument = user.documents.find((d) => d.type !== 'SELFIE')
  const selfie = user.documents.find((d) => d.type === 'SELFIE')
  const status = SIGNUP_STATUS[user.status]
  const underage = user.age < MIN_AGE

  return (
    <>
      <div className="pessoa">
        <span className="avatar avatar--56" aria-hidden="true">
          {initials(user.name)}
        </span>
        <div>
          <b>{user.name}</b>
          <small>{profileLabel(user)}</small>
        </div>
        <Chip tone={status.tone}>{status.label}</Chip>
      </div>
      {user.status === 'REJECTED' && (
        <div className="alerta alerta--at">
          <Icon name="undo" />
          <div className="alerta__tx">
            <b>Cadastro devolvido</b>
            {user.rejectionReason}
          </div>
        </div>
      )}
      {underage && (
        <div className="alerta alerta--er">
          <Icon name="block" />
          <div className="alerta__tx">
            <b>Menor de 18 anos</b>
            Não pode usar o app, então o cadastro não pode ser aprovado.
          </div>
        </div>
      )}
      <div className="docs">
        <Photo document={idDocument} label={idDocument ? `Foto do ${idDocument.type} de ${user.name}` : 'Documento'} />
        <Photo document={selfie} label={selfie ? `Selfie de ${user.name}` : 'Selfie'} />
      </div>
      <dl className="dados">
        <Row label="CPF">
          <span className="num">{cpfMasked(user.cpf)}</span>
        </Row>
        <Row label="Nascimento">
          {date(user.birthDate)}, {user.age} anos
        </Row>
        <Row label="Celular">{phone(user.phone)}</Row>
        <Row label="E-mail">{user.email}</Row>
        <Row label="Endereço">
          <Address address={user.address} />
        </Row>
        {user.skills.length > 0 && <Row label="Serviços">{user.skills.join(', ')}</Row>}
      </dl>
      {user.status === 'PENDING_REVIEW' && (
        <p className="peq sec-tx">Compare o rosto da selfie com o do documento e confira se o nome e a data de nascimento batem com o cadastro.</p>
      )}
    </>
  )
}

// `onReviewed()` avisa que o cadastro foi aprovado ou devolvido: a tela fecha a gaveta e atualiza a lista.
export function SignupDrawer({ userId, onClose, onReviewed }) {
  const api = useApi()
  const toast = useToast()
  const { data: user, error, loading, reload } = useAsync(() => api.user(userId), [api, userId])
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState(null)
  const [rejecting, setRejecting] = useState(false)

  async function approve() {
    setSending(true)
    setFailure(null)
    try {
      await api.approveUser(userId)
      toast.show(`Cadastro de ${firstName(user)} aprovado.`, 'ok')
      onReviewed()
    } catch (problem) {
      setFailure(problem.message)
      setSending(false)
    }
  }

  function handleRejected() {
    toast.show(`Cadastro de ${firstName(user)} devolvido. A pessoa recebe o motivo.`, 'ok')
    onReviewed()
  }

  const footer = user?.status === 'PENDING_REVIEW' && (
    <>
      <button type="button" className="btn btn--secundario" disabled={sending} onClick={() => setRejecting(true)}>
        Devolver
      </button>
      {user.age >= MIN_AGE && (
        <button type="button" className="btn btn--principal" disabled={sending} aria-busy={sending} onClick={approve}>
          Aprovar
        </button>
      )}
    </>
  )

  return (
    <>
      <Drawer open title="Verificar cadastro" onClose={onClose} footer={footer}>
        {failure && (
          <div className="alerta alerta--er" role="alert">
            <Icon name="error" />
            <div className="alerta__tx">{failure}</div>
          </div>
        )}
        {user && <SignupDetail user={user} />}
        {loading && !user && <p className="sec-tx">Carregando…</p>}
        {error && !loading && (
          <EmptyState icon="cloud_off" title={error.message}>
            <button type="button" className="btn btn--secundario" onClick={reload}>
              Tentar de novo
            </button>
          </EmptyState>
        )}
      </Drawer>
      {rejecting && <RejectModal user={user} onClose={() => setRejecting(false)} onRejected={handleRejected} />}
    </>
  )
}
