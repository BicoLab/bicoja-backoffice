import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useApi } from '../api/ApiContext'
import { clearToken, getToken, onUnauthorized, saveToken } from './session'

const NOT_TEAM = 'Esta conta não é da equipe do Bico Já'
const SIGNED_OUT = { user: null, loading: false, error: null, expired: false }

const AuthContext = createContext(null)

// `loading` e `error` são da conferência do token guardado, ao abrir ou recarregar a página.
export function AuthProvider({ children }) {
  const api = useApi()
  const [state, setState] = useState(() => ({ ...SIGNED_OUT, loading: Boolean(getToken()) }))

  // Só aceita o token se ele for de alguém da equipe.
  const loadAdmin = useCallback(async () => {
    const user = await api.me()
    if (!user.admin) {
      clearToken()
      throw new Error(NOT_TEAM)
    }
    setState({ ...SIGNED_OUT, user })
  }, [api])

  const restore = useCallback(async () => {
    try {
      await loadAdmin()
    } catch (error) {
      // Sem token, o 401 ou a conta de fora da equipe já encerraram a sessão. Com token, foi falha do servidor.
      setState((previous) => ({ ...previous, loading: false, error: getToken() ? error : null }))
    }
  }, [loadAdmin])

  useEffect(
    () =>
      onUnauthorized(() => {
        clearToken()
        setState({ ...SIGNED_OUT, expired: true })
      }),
    [],
  )

  useEffect(() => {
    if (getToken()) restore()
  }, [restore])

  const retry = useCallback(() => {
    setState({ ...SIGNED_OUT, loading: true })
    restore()
  }, [restore])

  const login = useCallback(
    async (email, password) => {
      // Um token antigo faria a senha errada parecer sessão vencida.
      clearToken()
      setState(SIGNED_OUT)
      const { token } = await api.login(email, password)
      saveToken(token)
      try {
        await loadAdmin()
      } catch (error) {
        clearToken()
        throw error
      }
    },
    [api, loadAdmin],
  )

  const logout = useCallback(() => {
    clearToken()
    setState(SIGNED_OUT)
  }, [])

  const value = useMemo(() => ({ ...state, login, logout, retry }), [state, login, logout, retry])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth precisa estar dentro de um AuthProvider')
  return auth
}
