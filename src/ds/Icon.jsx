// Ícone Material Symbols Rounded. Decorativo: o texto ao lado dá o sentido.
export function Icon({ name, className = '' }) {
  return (
    <span translate="no" className={`ic ${className}`.trim()} aria-hidden="true">
      {name}
    </span>
  )
}
