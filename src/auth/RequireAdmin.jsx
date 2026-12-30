import { Navigate, useLocation } from 'react-router'
import { EmptyState } from '../ds/EmptyState'
import { useAuth } from './AuthContext'

// Só mostra o conteúdo para a equipe; sem sessão, vai para a tela de entrar e guarda a rota de volta.
export function RequireAdmin({ children }) {
  const { user, loading, error, retry } = useAuth()
  const { pathname, search } = useLocation()

  if (user) return children
  if (loading) {
    return (
      <main className="adm-conteudo">
        <p className="sec-tx" role="status">
          Carregando o painel…
        </p>
      </main>
    )
  }
  if (error) {
    return (
      <main className="adm-conteudo">
        <EmptyState icon="cloud_off" title="O painel não abriu" text={error.message}>
          <button type="button" className="btn btn--secundario" onClick={retry}>
            Tentar de novo
          </button>
        </EmptyState>
      </main>
    )
  }
  return <Navigate to={`/login?volta=${encodeURIComponent(pathname + search)}`} replace />
}
