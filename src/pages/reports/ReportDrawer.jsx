import { useRef, useState } from 'react'
import { useApi } from '../../api/ApiContext'
import { useAsync } from '../../api/useAsync'
import { Chip } from '../../ds/Chip'
import { DataRow } from '../../ds/DataRow'
import { Drawer } from '../../ds/Drawer'
import { Icon } from '../../ds/Icon'
import { LoadError } from '../../ds/LoadError'
import { useToast } from '../../ds/Toast'
import { dateTime, firstName } from '../../format'
import { decisionsFor } from './decisions'
import { OUTCOMES, REASONS, ROLES, SEVERITIES, historyText, isOpen, isSuspended } from './report'

function Section({ title, children }) {
  return (
    <section className="secao">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

function ReportDetail({ report }) {
  const { reported, decidedBy } = report
  const severity = SEVERITIES[report.severity]
  return (
    <>
      <div className="chips">
        <Chip tone={severity.tone}>{severity.label}</Chip>
        <Chip tone={isOpen(report) ? 'at' : 'ok'}>{isOpen(report) ? 'Aberta' : 'Encerrada'}</Chip>
        {isSuspended(report) && <Chip tone="er">Suspenso automaticamente</Chip>}
      </div>
      <dl className="dados">
        <DataRow label="Denunciado">
          {reported.name}, {ROLES[reported.role]}
        </DataRow>
        <DataRow label="Feita por">{report.reporter.name}</DataRow>
        <DataRow label="Motivo">{REASONS[report.reason]}</DataRow>
        <DataRow label="Serviço">
          {report.jobCode}, {report.jobTitle}
        </DataRow>
        <DataRow label="Recebida">{dateTime(report.createdAt)}</DataRow>
      </dl>
      <Section title="Relato">
        <blockquote className="relato">{report.description}</blockquote>
      </Section>
      <Section title={`Histórico de ${firstName(reported.name)}`}>
        <p className="sec-tx">{historyText(report.reportedHistory)}</p>
      </Section>
      {!isOpen(report) && (
        <Section title="Decisão">
          <p>
            {OUTCOMES[report.decision]}
            {decidedBy && `, por ${decidedBy.name}`}
          </p>
        </Section>
      )}
    </>
  )
}

function DecisionField({ severity, value, error, firstRef, onChange }) {
  return (
    <div className={error ? 'campo campo--erro' : 'campo'}>
      <span className="campo__rotulo" id="decisao">
        Decisão
      </span>
      <div className="decisoes" role="radiogroup" aria-labelledby="decisao" aria-describedby={error ? 'decisao-erro' : undefined}>
        {decisionsFor(severity).map((option, i) => (
          <label key={option.value} className="marca marca--opcao op-cartao">
            <input
              ref={i === 0 ? firstRef : undefined}
              type="radio"
              name="decisao"
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className="marca__caixa" />
            <span>
              <b>{option.label}</b>
              {option.help && <small>{option.help}</small>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <span className="campo__msg" id="decisao-erro">
          <Icon name="error" />
          {error}
        </span>
      )}
    </div>
  )
}

// `onDecided()` avisa que a denúncia foi encerrada: a tela fecha a gaveta e atualiza a lista.
export function ReportDrawer({ reportId, code, onClose, onDecided }) {
  const api = useApi()
  const toast = useToast()
  const { data: report, error, loading, reload } = useAsync(() => api.report(reportId), [api, reportId])
  const [decision, setDecision] = useState(null)
  const [missing, setMissing] = useState(false)
  const [failure, setFailure] = useState(null)
  const [sending, setSending] = useState(false)
  const firstOptionRef = useRef(null)

  function choose(value) {
    setDecision(value)
    setMissing(false)
  }

  async function decide() {
    if (!decision) {
      setMissing(true)
      return firstOptionRef.current.focus()
    }
    setFailure(null)
    setSending(true)
    try {
      await api.decideReport(reportId, decision)
      toast.show(`Denúncia ${code} encerrada.`, 'ok')
      onDecided()
    } catch (problem) {
      setFailure(problem.message)
      setSending(false)
    }
  }

  const open = report && isOpen(report)
  const footer = open && (
    <>
      <button type="button" className="btn btn--texto" onClick={onClose}>
        Cancelar
      </button>
      <button type="button" className="btn btn--principal" disabled={sending} aria-busy={sending} onClick={decide}>
        Registrar decisão
      </button>
    </>
  )

  return (
    <Drawer open title={`Denúncia ${code}`} onClose={onClose} footer={footer}>
      {report && <ReportDetail report={report} />}
      {open && (
        <DecisionField
          severity={report.severity}
          value={decision}
          error={missing && 'Escolha uma decisão.'}
          firstRef={firstOptionRef}
          onChange={choose}
        />
      )}
      {failure && (
        <div className="alerta alerta--er" role="alert">
          <Icon name="error" />
          <div className="alerta__tx">{failure}</div>
        </div>
      )}
      {!report && !error && <p className="sec-tx">Carregando…</p>}
      {error && <LoadError error={error} loading={loading} onRetry={reload} />}
    </Drawer>
  )
}
