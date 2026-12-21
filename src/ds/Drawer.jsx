import { CloseButton, OpenDialog } from './Modal'

// Gaveta lateral (.gaveta do design system) para o detalhe de um item.
export function Drawer({ open, title, onClose, footer, children }) {
  if (!open) return null
  return (
    <OpenDialog className="gaveta" onClose={onClose} title={title}>
      <div className="gaveta__cab">
        <h2>{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="gaveta__corpo">{children}</div>
      {footer && <div className="gaveta__rodape">{footer}</div>}
    </OpenDialog>
  )
}
