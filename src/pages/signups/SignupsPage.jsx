import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { Chip } from '../../ds/Chip'
import { EmptyState } from '../../ds/EmptyState'
import { Pager } from '../../ds/Pager'
import { dateTime, initials } from '../../format'
import { SignupDrawer } from './SignupDrawer'
import { SIGNUP_STATUS, profileLabel } from './signup'

const TABS = [
  { label: 'Todos', status: undefined },
  { label: 'Em análise', status: 'PENDING_REVIEW' },
  { label: 'Aprovados', status: 'APPROVED' },
  { label: 'Devolvidos', status: 'REJECTED' },
]

function SignupRow({ user, onOpen }) {
  const status = SIGNUP_STATUS[user.status]
  const pending = user.status === 'PENDING_REVIEW'
  return (
    <tr>
      <td data-label="">
        <div className="pessoa">
          <span className="avatar" aria-hidden="true">
            {initials(user.name)}
          </span>
          <div>
            <b>{user.name}</b>
            <small>{user.neighborhood}</small>
          </div>
        </div>
      </td>
      <td data-label="Perfil">{profileLabel(user)}</td>
      <td data-label="Documento">{user.documentType ? `${user.documentType} e selfie` : 'Não enviado'}</td>
      <td data-label="Enviado">{user.documentsSentAt ? dateTime(user.documentsSentAt) : 'Não enviado'}</td>
      <td data-label="Situação">
        <Chip tone={status.tone}>{status.label}</Chip>
      </td>
      <td data-label="" className="dir">
        <button
          type="button"
          className={`btn btn--${pending ? 'principal' : 'secundario'} btn--peq`}
          aria-label={`${pending ? 'Verificar' : 'Ver'} cadastro de ${user.name}`}
          onClick={() => onOpen(user.id)}
        >
          {pending ? 'Verificar' : 'Ver'}
        </button>
      </td>
    </tr>
  )
}

function SignupsTable({ users, onOpen }) {
  if (!users.length) return <EmptyState title="Nenhum cadastro encontrado" text="Não há cadastros nesta situação." />
  return (
    <div className="tabela-caixa">
      <table className="tabela tabela--empilha">
        <thead>
          <tr>
            <th>Pessoa</th>
            <th>Perfil</th>
            <th>Documento</th>
            <th>Enviado</th>
            <th>Situação</th>
            <th aria-label="Ação" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <SignupRow key={user.id} user={user} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SignupsPage() {
  const api = useApi()
  const [{ status, page }, setQuery] = useState({ status: undefined, page: 0 })
  const [openId, setOpenId] = useState(null)
  const list = useAsync(() => api.users({ status, page }), [api, status, page])
  // O contrato não traz a contagem por situação: ela vem do total de cada lista.
  const counts = useAsync(() => Promise.all(TABS.map((tab) => api.users({ status: tab.status, page: 0 }).then((r) => r.page.totalElements))), [api])

  function reload() {
    list.reload()
    counts.reload()
  }

  function handleReviewed() {
    setOpenId(null)
    // Era o último da página: volta uma, para não mostrar uma página vazia.
    if (status && page > 0 && list.data?.content.length === 1) setQuery({ status, page: page - 1 })
    reload()
  }

  return (
    <>
      <div className="adm-titulo">
        <div>
          <h1>Cadastros</h1>
          <p>Contas criadas no app, com documento e selfie.</p>
        </div>
      </div>
      <div className="barra">
        <div className="seg" role="group" aria-label="Filtrar cadastros">
          {TABS.map((tab, i) => (
            <button key={tab.label} type="button" aria-pressed={tab.status === status} onClick={() => setQuery({ status: tab.status, page: 0 })}>
              {tab.label} {counts.data && <span className="cont">{counts.data[i]}</span>}
            </button>
          ))}
        </div>
      </div>
      {list.error && (
        <EmptyState icon="cloud_off" title={list.error.message}>
          <button type="button" className="btn btn--secundario" disabled={list.loading} onClick={reload}>
            Tentar de novo
          </button>
        </EmptyState>
      )}
      {!list.data && !list.error && <p className="sec-tx">Carregando…</p>}
      {list.data && (
        <>
          <SignupsTable users={list.data.content} onOpen={setOpenId} />
          <Pager page={list.data.page} onChange={(next) => setQuery({ status, page: next })} />
        </>
      )}
      {openId && <SignupDrawer userId={openId} onClose={() => setOpenId(null)} onReviewed={handleReviewed} />}
    </>
  )
}
