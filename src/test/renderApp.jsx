import { render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../App'
import { ApiProvider } from '../api/ApiContext'
import { createFixtures } from '../api/fixtures'
import { mockApi } from '../api/mockApi'
import { AuthProvider } from '../auth/AuthContext'
import { getToken } from '../auth/session'
import { ToastProvider } from '../ds/Toast'

export const ADMIN = { email: 'admin@bicoja.dev', password: 'senha-demo-123' }

export function createMockApi(overrides = {}) {
  return { ...mockApi(createFixtures(), { getToken }), ...overrides }
}

function CurrentRoute() {
  const { pathname, search } = useLocation()
  return <output data-testid="route">{pathname + search}</output>
}

// O painel inteiro numa rota, com a API simulada (ou a que o teste passar).
export function renderApp(path, api = createMockApi()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <ApiProvider api={api}>
          <AuthProvider>
            <App />
            <CurrentRoute />
          </AuthProvider>
        </ApiProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
}
