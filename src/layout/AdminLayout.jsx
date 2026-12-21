import { useState } from 'react'
import { NavLink } from 'react-router'
import { Icon } from '../ds/Icon'
import { getTheme, toggleTheme } from '../ds/theme'
import { initials } from '../format'
import { MENU } from './menu'

// badges: { pending: número, reports: número } para os selos do menu.
export function AdminLayout({ adminName, onLogout, badges = {}, children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setThemeState] = useState(getTheme)
  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className="adm">
        <aside className={menuOpen ? 'adm-menu aberto' : 'adm-menu'} aria-label="Menu lateral">
          <span className="logo adm-menu__marca">
            <span className="logo__sinal">B</span>Painel Bico Já
          </span>
          <nav aria-label="Menu do painel">
            {MENU.map((item) =>
              item.group ? (
                <div key={item.group} className="adm-menu__grupo">
                  {item.group}
                </div>
              ) : (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={closeMenu}>
                  <Icon name={item.icon} />
                  {item.label}
                  {badges[item.badge] > 0 && (
                    <span className="selo" aria-hidden="true">
                      {badges[item.badge]}
                    </span>
                  )}
                </NavLink>
              ),
            )}
          </nav>
        </aside>
        <div className={menuOpen ? 'adm-veu aberto' : 'adm-veu'} onClick={closeMenu} />

        <div className="adm-coluna">
          <header className="adm-topo">
            <button type="button" className="btn btn--icone adm-btn-menu" aria-label="Abrir menu" onClick={() => setMenuOpen(true)}>
              <Icon name="menu" />
            </button>
            <span className="cresce" />
            <button
              type="button"
              className="btn btn--icone"
              aria-label="Alternar tema claro e escuro"
              title={theme === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'}
              onClick={() => setThemeState(toggleTheme())}
            >
              <Icon name="contrast" />
            </button>
            {adminName && (
              <div className="pessoa">
                <span className="avatar avatar--d" aria-hidden="true">
                  {initials(adminName)}
                </span>
                <div className="adm-topo__nome">
                  <b className="peq">{adminName}</b>
                  <small>Administrador</small>
                </div>
              </div>
            )}
            <button type="button" className="btn btn--texto" onClick={onLogout}>
              <Icon name="logout" />
              Sair
            </button>
          </header>
          <main className="adm-conteudo" id="conteudo">
            {children}
          </main>
        </div>
      </div>
    </>
  )
}
