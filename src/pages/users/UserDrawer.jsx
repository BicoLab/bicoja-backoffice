import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { Chip } from '../../ds/Chip'
import { AddressLines, DataRow } from '../../ds/DataRow'
import { Drawer } from '../../ds/Drawer'
import { Icon } from '../../ds/Icon'
import { LoadError } from '../../ds/LoadError'
import { Person } from '../../ds/Person'
import { useToast } from '../../ds/Toast'
import { cpfMasked, date, firstName, phone, stars } from '../../format'
import { SuspendModal } from './SuspendModal'
import { canSuspend, userStatus } from './user'

function Score({ rating, role }) {
  const { average, count, completedJobs } = rating
  return (
    <div>
      <b>
        {count > 0 ? (
          <>
            {stars(average)}
            <Icon name="star" />
          </>
        ) : (
          '-'
        )}
      </b>
      <small>{role}</small>
      <small>
        {completedJobs} {completedJobs === 1 ? 'serviço' : 'serviços'}
      </small>
    </div>
  )
}

function UserDetail({ user }) {
  const status = userStatus(user)
  const { suspension } = user
  return (
    <>
      <Person name={user.name} detail={`${user.address.neighborhood}, desde ${date(user.createdAt)}`} large>
        <Chip tone={status.tone}>{status.label}</Chip>
      </Person>
      {suspension && (
        <div className="alerta alerta--er">
          <Icon name="block" />
          <div className="alerta__tx">
            <b>{suspension.endsAt ? `Suspensa até ${date(suspension.endsAt)}` : 'Suspensa, sem data para terminar'}</b>
            {suspension.reason}
          </div>
        </div>
      )}
      {user.status === 'REJECTED' && (
        <div className="alerta alerta--at">
          <Icon name="undo" />
          <div className="alerta__tx">
            <b>Cadastro devolvido</b>
            {user.rejectionReason}
          </div>
        </div>
      )}
      <div className="placar">
        <Score rating={user.asProfessional} role="como profissional" />
        <Score rating={user.asClient} role="como contratante" />
      </div>
      <dl className="dados">
        <DataRow label="E-mail">{user.email}</DataRow>
        <DataRow label="Celular">{phone(user.phone)}</DataRow>
        <DataRow label="CPF">
          <span className="num">{cpfMasked(user.cpf)}</span>
        </DataRow>
        <DataRow label="Nascimento">
          {date(user.birthDate)}, {user.age} anos
        </DataRow>
        <DataRow label="Endereço">
          <AddressLines address={user.address} />
        </DataRow>
        <DataRow label="Faz">{user.canWork ? user.skills.join(', ') : 'Só contrata'}</DataRow>
      </dl>
    </>
  )
}

// `onSuspended()` avisa que a conta foi suspensa: a tela fecha a gaveta e atualiza a lista.
export function UserDrawer({ userId, name, onClose, onSuspended }) {
  const api = useApi()
  const toast = useToast()
  const { data: user, error, loading, reload } = useAsync(() => api.user(userId), [api, userId])
  const [suspending, setSuspending] = useState(false)

  function handleSuspended() {
    toast.show(`Conta de ${firstName(name)} suspensa.`, 'ok')
    onSuspended()
  }

  const footer = user && canSuspend(user) && (
    <button type="button" className="btn btn--perigo-contorno" onClick={() => setSuspending(true)}>
      <Icon name="block" />
      Suspender
    </button>
  )

  return (
    <>
      <Drawer open title={name} onClose={onClose} footer={footer}>
        {user && <UserDetail user={user} />}
        {!user && !error && <p className="sec-tx">Carregando…</p>}
        {error && <LoadError error={error} loading={loading} onRetry={reload} />}
      </Drawer>
      {suspending && <SuspendModal user={user} onClose={() => setSuspending(false)} onSuspended={handleSuspended} />}
    </>
  )
}
