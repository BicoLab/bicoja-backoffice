import { initials } from '../format'

// Avatar com as iniciais, nome e uma linha de apoio (.pessoa do design system).
export function Person({ name, detail, large = false, children }) {
  return (
    <div className="pessoa">
      <span className={large ? 'avatar avatar--56' : 'avatar'} aria-hidden="true">
        {initials(name)}
      </span>
      <div>
        <b>{name}</b>
        {detail && <small>{detail}</small>}
      </div>
      {children}
    </div>
  )
}
