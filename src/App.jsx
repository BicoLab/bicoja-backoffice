import { Navigate, Outlet, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import { RequireAdmin } from './auth/RequireAdmin'
import { EmptyState } from './ds/EmptyState'
import { AdminLayout } from './layout/AdminLayout'
import { MENU } from './layout/menu'
import { LoginPage } from './pages/login/LoginPage'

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
        {MENU.filter((item) => item.to).map((item) => (
          <Route key={item.to} path={item.to} element={<Soon title={item.label} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
