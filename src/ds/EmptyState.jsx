import { Icon } from './Icon'

export function EmptyState({ icon = 'search_off', title, text, children }) {
  return (
    <div className="cartao vazio">
      <Icon name={icon} />
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}
