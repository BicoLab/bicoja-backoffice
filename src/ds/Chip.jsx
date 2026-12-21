// Chip de situação. tone: ok, inf, at, er, marca ou vazio (neutro).
export function Chip({ tone, children }) {
  return <span className={tone ? `chip chip--${tone}` : 'chip'}>{children}</span>
}
