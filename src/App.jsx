import { Route, Routes } from 'react-router'
import { EmptyState } from './ds/EmptyState'
import { AdminLayout } from './layout/AdminLayout'
import { MENU } from './layout/menu'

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

export default function App() {
  return (
    <AdminLayout adminName="Equipe Bico Já" onLogout={() => {}}>
      <Routes>
        {MENU.filter((item) => item.to).map((item) => (
          <Route key={item.to} path={item.to} element={<Soon title={item.label} />} />
        ))}
      </Routes>
    </AdminLayout>
  )
}
