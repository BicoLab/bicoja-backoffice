import { EmptyState } from './EmptyState'

// Falha ao carregar uma lista ou um detalhe: a mensagem do ApiError e o botão de repetir.
export function LoadError({ error, loading, onRetry }) {
  return (
    <EmptyState icon="cloud_off" title={error.message}>
      <button type="button" className="btn btn--secundario" disabled={loading} onClick={onRetry}>
        Tentar de novo
      </button>
    </EmptyState>
  )
}
