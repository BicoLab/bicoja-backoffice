import { useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { Chip } from '../../ds/Chip'
import { EmptyState } from '../../ds/EmptyState'
import { LoadError } from '../../ds/LoadError'
import { Pager } from '../../ds/Pager'
import { dateTime } from '../../format'
import { ReportDrawer } from './ReportDrawer'
import { REASONS, ROLES, SEVERITIES, isOpen, isSuspended } from './report'

const TABS = [
  { label: 'Abertas', status: 'OPEN' },
  { label: 'Encerradas', status: 'CLOSED' },
  { label: 'Todas', status: undefined },
]

function ReportRow({ report, onOpen }) {
  const severity = SEVERITIES[report.severity]
  const action = isOpen(report) ? 'Analisar' : 'Ver'
  const urgent = isOpen(report) && report.severity === 'SEVERE'
  return (
    <tr>
      <td data-label="Denunciado">
        <div className="cel">
          <b>{report.reported.name}</b>, {ROLES[report.reported.role]}
        </div>
      </td>
      <td data-label="Motivo">{REASONS[report.reason]}</td>
      <td data-label="Gravidade">
        <Chip tone={severity.tone}>{isSuspended(report) ? `${severity.label}, suspenso` : severity.label}</Chip>
      </td>
      <td data-label="Serviço">
        <span className="num sem-quebra">{report.jobCode}</span>
      </td>
      <td data-label="Recebida">{dateTime(report.createdAt)}</td>
      <td data-label="" className="dir">
        <button
          type="button"
          className={`btn btn--${urgent ? 'principal' : 'secundario'} btn--peq`}
          aria-label={`${action} denúncia ${report.code}`}
          onClick={() => onOpen(report)}
        >
          {action}
        </button>
      </td>
    </tr>
  )
}

function ReportsTable({ reports, status, onOpen }) {
  if (!reports.length) {
    return status === 'OPEN' ? (
      <EmptyState icon="task_alt" title="Nenhuma denúncia aberta" text="Todas as denúncias foram analisadas." />
    ) : (
      <EmptyState title="Nenhuma denúncia aqui" text="Não há denúncias neste filtro." />
    )
  }
  return (
    <div className="tabela-caixa">
      <table className="tabela tabela--empilha">
        <thead>
          <tr>
            <th>Denunciado</th>
            <th>Motivo</th>
            <th>Gravidade</th>
            <th>Serviço</th>
            <th>Recebida</th>
            <th aria-label="Ação" />
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ReportsPage() {
  const api = useApi()
  const [{ status, page }, setQuery] = useState({ status: 'OPEN', page: 0 })
  const [opened, setOpened] = useState(null)
  const list = useAsync(() => api.reports({ status, page }), [api, status, page])
  const total = list.data?.page.totalElements

  function handleDecided() {
    setOpened(null)
    // Era a última da página: volta uma, para não mostrar uma página vazia.
    if (status && page > 0 && list.data?.content.length === 1) setQuery({ status, page: page - 1 })
    list.reload()
  }

  return (
    <>
      <div className="adm-titulo">
        <div>
          <h1>Denúncias</h1>
          <p>Feitas por contratantes e profissionais, ligadas a um serviço.</p>
        </div>
      </div>
      <div className="barra">
        <div className="seg" role="group" aria-label="Filtrar denúncias">
          {TABS.map((tab) => (
            <button key={tab.label} type="button" aria-pressed={tab.status === status} onClick={() => setQuery({ status: tab.status, page: 0 })}>
              {tab.label}
            </button>
          ))}
        </div>
        <span className="peq sec-tx" aria-live="polite">
          {list.data && `${total} ${total === 1 ? 'denúncia' : 'denúncias'}`}
        </span>
      </div>
      {list.error && <LoadError error={list.error} loading={list.loading} onRetry={list.reload} />}
      {!list.data && !list.error && <p className="sec-tx">Carregando…</p>}
      {list.data && (
        <>
          <ReportsTable reports={list.data.content} status={status} onOpen={setOpened} />
          <Pager page={list.data.page} onChange={(next) => setQuery({ status, page: next })} />
        </>
      )}
      {opened && <ReportDrawer reportId={opened.id} code={opened.code} onClose={() => setOpened(null)} onDecided={handleDecided} />}
    </>
  )
}
