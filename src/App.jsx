import { Navigate, Outlet, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { RequireAdmin } from './auth/RequireAdmin'
import { EmptyState } from './ds/EmptyState'
import { AdminLayout } from './layout/AdminLayout'
import { MENU } from './layout/menu'
import { LoginPage } from './pages/login/LoginPage'
import { ReportsPage } from './pages/reports/ReportsPage'
import { SignupsPage } from './pages/signups/SignupsPage'
import { SuspensionsPage } from './pages/suspensions/SuspensionsPage'
import { UsersPage } from './pages/users/UsersPage'

// Telas prontas; as outras rotas do menu mostram "Tela em construção".
const PAGES = { '/cadastros': SignupsPage, '/denuncias': ReportsPage, '/usuarios': UsersPage, '/suspensoes': SuspensionsPage }

function Soon({ title }) {
  return (
    <>
      <div className="adm-titulo">
        <div>
          <h1>{title}</h1>
        </div>
      </div>
      <EmptyState icon="construction" title="Tela em construção" text="Esta tela entra numa das próximas etapas do painel." />
    </>
  )
}

function Panel() {
  const { user, logout } = useAuth()
  return (
    <AdminLayout adminName={user.name} onLogout={logout}>
      <Outlet />
    </AdminLayout>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAdmin>
            <Panel />
          </RequireAdmin>
        }
      >
        {MENU.filter((item) => item.to).map((item) => {
          const Page = PAGES[item.to]
          return <Route key={item.to} path={item.to} element={Page ? <Page /> : <Soon title={item.label} />} />
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
