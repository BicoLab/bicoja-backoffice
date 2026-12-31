import { Icon } from './Icon'

export const REASON_REQUIRED = 'Escreva o motivo. A pessoa recebe esse texto.'

// Campo "Motivo" dos modais: o texto é o que a pessoa recebe. Só pode haver um na tela.
export function ReasonField({ inputRef, error, placeholder }) {
  return (
    <div className={error ? 'campo campo--erro' : 'campo'}>
      <label htmlFor="motivo">Motivo</label>
      <span className="campo__ctl">
        <textarea
          id="motivo"
          ref={inputRef}
          maxLength={500}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'motivo-erro' : undefined}
        />
      </span>
      {error && (
        <span className="campo__msg" id="motivo-erro">
          <Icon name="error" />
          {error}
        </span>
      )}
    </div>
  )
}
