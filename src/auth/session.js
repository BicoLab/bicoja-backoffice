// O token do administrador fica só nesta aba (sessionStorage), nunca no localStorage.
const KEY = 'bj-admin-token'
const listeners = new Set()

export const getToken = () => sessionStorage.getItem(KEY)
export const saveToken = (token) => sessionStorage.setItem(KEY, token)
export const clearToken = () => sessionStorage.removeItem(KEY)

// A camada de API avisa aqui quando o servidor recusa o token (401); o AuthProvider escuta.
export const notifyUnauthorized = () => listeners.forEach((listener) => listener())

export function onUnauthorized(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
