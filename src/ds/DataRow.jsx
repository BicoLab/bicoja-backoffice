// Uma linha de <dl className="dados">.
export function DataRow({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function AddressLines({ address }) {
  const { street, number, complement, neighborhood, city, state, cep } = address
  return (
    <span>
      {[street, number, complement].filter(Boolean).join(', ')}
      <br />
      {neighborhood}, {city}, {state}
      <br />
      CEP {cep}
    </span>
  )
}
