import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { Chip } from '../../ds/Chip'
import { EmptyState } from '../../ds/EmptyState'
import { LoadError } from '../../ds/LoadError'
import { Pager } from '../../ds/Pager'
import { Person } from '../../ds/Person'
import { stars } from '../../format'
import { UserDrawer } from './UserDrawer'
import { userStatus } from './user'

const TABS = [
  { label: 'Todos', works: undefined },
  { label: 'Trabalham', works: true },
  { label: 'Só contratam', works: false },
]

function Ratings({ user }) {
  const { asProfessional, asClient } = user
  if (!asProfessional.count && !asClient.count) return <span className="sec-tx">Sem notas</span>
  return (
    <span className="notas-lista">
      {asProfessional.count > 0 && <span className="sem-quebra">Profissional {stars(asProfessional.average)}</span>}
      {asClient.count > 0 && <span className="sem-quebra">Contratante {stars(asClient.average)}</span>}
    </span>
  )
}

function UserRow({ user, onOpen }) {
  const status = userStatus(user)
  return (
    <tr>
      <td data-label="">
        <Person name={user.name} detail={user.neighborhood} />
      </td>
      <td data-label="Faz">{user.canWork ? user.skills.join(', ') : <span className="sec-tx">Só contrata</span>}</td>
      <td data-label="Notas">
        <Ratings user={user} />
      </td>
      <td data-label="Serviços">
        <span className="num">{user.completedJobs}</span>
      </td>
      <td data-label="Situação">
        <Chip tone={status.tone}>{status.label}</Chip>
      </td>
      <td data-label="" className="dir">
        <button type="button" className="btn btn--secundario btn--peq" aria-label={`Ver ${user.name}`} onClick={() => onOpen(user)}>
          Ver
        </button>
      </td>
    </tr>
  )
}

function UsersTable({ users, onOpen }) {
  if (!users.length) return <EmptyState title="Ninguém encontrado" text="Não há contas neste filtro." />
  return (
    <div className="tabela-caixa">
      <table className="tabela tabela--empilha">
        <thead>
          <tr>
            <th>Pessoa</th>
            <th>Faz</th>
            <th>Notas</th>
            <th>Serviços</th>
            <th>Situação</th>
            <th aria-label="Ação" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRow key={user.id} user={user} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function UsersPage() {
  const api = useApi()
  const [{ works, page }, setQuery] = useState({ works: undefined, page: 0 })
  const [opened, setOpened] = useState(null)
  const list = useAsync(() => api.users({ works, page }), [api, works, page])
  const total = list.data?.page.totalElements

  function handleSuspended() {
    setOpened(null)
    list.reload()
  }

  return (
    <>
      <div className="adm-titulo">
        <div>
          <h1>Usuários</h1>
          <p>Uma conta contrata e trabalha. Quem marcou algum serviço no perfil também trabalha.</p>
        </div>
      </div>
      <div className="barra">
        <div className="seg" role="group" aria-label="Filtrar usuários">
          {TABS.map((tab) => (
            <button key={tab.label} type="button" aria-pressed={tab.works === works} onClick={() => setQuery({ works: tab.works, page: 0 })}>
              {tab.label}
            </button>
          ))}
        </div>
        <span className="peq sec-tx" aria-live="polite">
          {list.data && `${total} ${total === 1 ? 'pessoa' : 'pessoas'}`}
        </span>
      </div>
      {list.error && <LoadError error={list.error} loading={list.loading} onRetry={list.reload} />}
      {!list.data && !list.error && <p className="sec-tx">Carregando…</p>}
      {list.data && (
        <>
          <UsersTable users={list.data.content} onOpen={setOpened} />
          <Pager page={list.data.page} onChange={(next) => setQuery({ works, page: next })} />
        </>
      )}
      {opened && <UserDrawer userId={opened.id} name={opened.name} onClose={() => setOpened(null)} onSuspended={handleSuspended} />}
    </>
  )
}
