import { ApiError } from './ApiError'

const NETWORK_MESSAGE = 'Não foi possível falar com o servidor'
const SERVER_MESSAGE = 'O servidor teve um problema. Tente de novo em instantes.'

function withQuery(url, query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.append(key, String(value))
  }
  const text = params.toString()
  return text ? `${url}?${text}` : url
}

async function toApiError(response) {
  try {
    const body = await response.json()
    if (body && typeof body.message === 'string') return new ApiError(response.status, body.message, body.fields ?? {})
  } catch {
    // corpo que não é JSON: cai na mensagem genérica
  }
  return new ApiError(response.status, SERVER_MESSAGE)
}

export function createHttp({ baseUrl, getToken, onUnauthorized, fetch: fetchFn }) {
  const doFetch = fetchFn ?? ((...args) => globalThis.fetch(...args))

  async function send(method, path, { query, body } = {}) {
    const token = getToken?.()
    const headers = {}
    if (token) headers.Authorization = `Bearer ${token}`
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    let response
    try {
      response = await doFetch(withQuery(baseUrl + path, query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(0, NETWORK_MESSAGE)
    }

    if (!response.ok) {
      // Um 401 sem token enviado é o login com senha errada, não uma sessão vencida.
      if (response.status === 401 && token) onUnauthorized?.()
      throw await toApiError(response)
    }
    return response
  }

  return {
    async get(path, query) {
      const response = await send('GET', path, { query })
      return response.status === 204 ? null : response.json()
    },
    async post(path, body) {
      const response = await send('POST', path, { body: body ?? {} })
      return response.status === 204 ? null : response.json()
    },
    async getBlob(path) {
      const response = await send('GET', path)
      return response.blob()
    },
  }
}
