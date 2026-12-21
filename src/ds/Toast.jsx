import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'

// Avisos rápidos (.avisos/.aviso do design system). Somem sozinhos em 5 segundos.
const ToastContext = createContext(null)
const ICONS = { ok: 'check_circle', er: 'error', inf: 'info' }
const DURATION = 5000

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const hide = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const show = useCallback(
    (text, tone = 'inf') => {
      const id = nextId.current++
      setToasts((list) => [...list, { id, text, tone }])
      setTimeout(() => hide(id), DURATION)
    },
    [hide],
  )

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="avisos" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`aviso aviso--${t.tone}`} role="status">
            <Icon name={ICONS[t.tone] || 'info'} />
            <span className="aviso__tx">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa de um ToastProvider')
  return ctx
}
