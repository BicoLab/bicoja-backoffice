import { useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { Icon } from '../../ds/Icon'

const EXPIRED = 'Sua sessão terminou. Entre de novo.'

// Só rotas do próprio painel: "//site" e "/\site" levariam para fora.
function returnRoute(value) {
  return value && /^\/(?![/\\])/.test(value) ? value : '/'
}

function validate(email, password) {
  const errors = {}
  if (!/^\S+@\S+$/.test(email)) errors.email = 'Escreva um e-mail válido.'
  if (!password) errors.password = 'Escreva sua senha.'
  return errors
}

function Field({ id, label, icon, error, children, ...input }) {
  return (
    <div className={error ? 'campo campo--erro' : 'campo'}>
      <label htmlFor={id}>{label}</label>
      <span className="campo__ctl">
        <Icon name={icon} />
        <input id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-erro` : undefined} {...input} />
        {children}
      </span>
      {error && (
        <span className="campo__msg" id={`${id}-erro`}>
          <Icon name="error" />
          {error}
        </span>
      )}
    </div>
  )
}

function Notice({ tone, icon, text, ...props }) {
  return (
    <div className={`alerta alerta--${tone}`} {...props}>
      <Icon name={icon} />
      <div className="alerta__tx">{text}</div>
    </div>
  )
}

export function LoginPage() {
  const { user, loading, expired, login } = useAuth()
  const [params] = useSearchParams()
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [sending, setSending] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const formRef = useRef(null)

  if (user) return <Navigate to={returnRoute(params.get('volta'))} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    const { email: emailInput, password: passwordInput } = formRef.current.elements
    const email = emailInput.value.trim()
    const password = passwordInput.value
    const found = validate(email, password)
    setErrors(found)
    setFailure(null)
    if (found.email) return emailInput.focus()
    if (found.password) return passwordInput.focus()

    setSending(true)
    try {
      await login(email, password)
    } catch (error) {
      setFailure(error.message)
      setSending(false)
    }
  }

  return (
    <main className="entrar">
      <form className="form" ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className="entrar__cab">
          <span className="logo">
            <span className="logo__sinal">B</span>Painel Bico Já
          </span>
          <h1>Entrar no painel</h1>
          <p className="sec-tx">Use o e-mail e a senha da sua conta da equipe.</p>
        </div>
        {expired && !failure && <Notice tone="at" icon="schedule" text={EXPIRED} role="status" />}
        {failure && <Notice tone="er" icon="error" text={failure} role="alert" />}
        <Field id="email" label="E-mail" icon="mail" type="email" autoComplete="username" error={errors.email} />
        <Field
          id="password"
          label="Senha"
          icon="lock"
          type={passwordVisible ? 'text' : 'password'}
          autoComplete="current-password"
          error={errors.password}
        >
          <button
            type="button"
            className="btn btn--icone campo__btn"
            aria-label={passwordVisible ? 'Ocultar senha' : 'Mostrar senha'}
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            <Icon name={passwordVisible ? 'visibility_off' : 'visibility'} />
          </button>
        </Field>
        <button type="submit" className="btn btn--principal btn--bloco btn--grande" disabled={sending || loading} aria-busy={sending}>
          Entrar
        </button>
      </form>
    </main>
  )
}
