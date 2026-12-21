import { useEffect, useRef } from 'react'
import { Icon } from './Icon'

// <dialog> nativo com as classes .modal do design system: foco preso e Esc fecha.
// Só existe na página enquanto está aberto.
export function Modal({ open, title, icon, tone = 'er', onClose, footer, children }) {
  if (!open) return null
  return (
    <OpenDialog className="modal" onClose={onClose} title={title}>
      <div className="modal__cab">
        {icon && (
          <span className={`modal__ic modal__ic--${tone}`}>
            <Icon name={icon} />
          </span>
        )}
        <h2>{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="modal__corpo">{children}</div>
      {footer && <div className="modal__rodape">{footer}</div>}
    </OpenDialog>
  )
}

export function OpenDialog({ className, title, onClose, children }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    const handleCancel = (event) => {
      event.preventDefault()
      onCloseRef.current?.()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [])

  const handleClick = (event) => {
    // Clique no fundo escurecido (fora da caixa) fecha, como no ds.js.
    if (event.target !== ref.current) return
    const r = ref.current.getBoundingClientRect()
    const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom
    if (!inside) onCloseRef.current?.()
  }

  return (
    <dialog ref={ref} className={className} aria-label={title} onClick={handleClick}>
      {children}
    </dialog>
  )
}

export function CloseButton({ onClose }) {
  return (
    <button type="button" className="btn btn--icone" aria-label="Fechar" onClick={onClose}>
      <Icon name="close" />
    </button>
  )
}
