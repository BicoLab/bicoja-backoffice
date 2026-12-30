// Páginas de uma lista do servidor (`page` do contrato, começando em 0). Some quando só há uma página.
export function Pager({ page, onChange }) {
  const { number, totalPages } = page
  if (totalPages <= 1) return null
  return (
    <nav className="paginas" aria-label="Páginas da lista">
      <button type="button" className="btn btn--secundario btn--peq" disabled={number === 0} onClick={() => onChange(number - 1)}>
        Anterior
      </button>
      <span className="peq sec-tx">
        Página {number + 1} de {totalPages}
      </span>
      <button type="button" className="btn btn--secundario btn--peq" disabled={number + 1 >= totalPages} onClick={() => onChange(number + 1)}>
        Próxima
      </button>
    </nav>
  )
}
