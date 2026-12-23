import { describe, expect, it, vi } from 'vitest'
import { ApiError } from './ApiError'
import { createHttp } from './http'

function jsonResponse(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function setup({ token = 'abc', response = jsonResponse(200, { ok: true }) } = {}) {
  const fetch = vi.fn().mockResolvedValue(response)
  const onUnauthorized = vi.fn()
  const http = createHttp({ baseUrl: 'http://api.test/api', getToken: () => token, onUnauthorized, fetch })
  return { http, fetch, onUnauthorized }
}

describe('http', () => {
  it('http_sendsBearerToken', async () => {
    const { http, fetch } = setup()
    await http.get('/admin/users', { status: 'PENDING_REVIEW', works: undefined, page: 0 })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('http://api.test/api/admin/users?status=PENDING_REVIEW&page=0')
    expect(init.method).toBe('GET')
    expect(init.headers.Authorization).toBe('Bearer abc')
  })

  it('http_postsJsonBody', async () => {
    const { http, fetch } = setup({ response: jsonResponse(204) })
    const result = await http.post('/admin/users/u1/reject', { reason: 'Foto cortada' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('http://api.test/api/admin/users/u1/reject')
    expect(init.method).toBe('POST')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(init.body)).toEqual({ reason: 'Foto cortada' })
    expect(result).toBeNull()
  })

  it('http_withoutToken_sendsNoAuthorization', async () => {
    const { http, fetch } = setup({ token: null })
    await http.post('/auth/login', { email: 'a@b.c', password: 'x' })
    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('http_errorBody_becomesApiError', async () => {
    const body = { message: 'Escreva o motivo. A pessoa recebe esse texto.', fields: { reason: 'Obrigatório' } }
    const { http } = setup({ response: jsonResponse(400, body) })
    const error = await http.post('/admin/users/u1/reject', { reason: '' }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe(body.message)
    expect(error.fields).toEqual(body.fields)
  })

  it('http_on401_callsOnUnauthorized', async () => {
    const { http, onUnauthorized } = setup({ response: jsonResponse(401, { message: 'Não autenticado', fields: {} }) })
    const error = await http.get('/admin/pending').catch((e) => e)
    expect(error.status).toBe(401)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('http_loginWrongPassword_doesNotCallOnUnauthorized', async () => {
    const response = jsonResponse(401, { message: 'E-mail ou senha incorretos', fields: {} })
    const { http, onUnauthorized } = setup({ token: null, response })
    const error = await http.post('/auth/login', { email: 'a@b.c', password: 'x' }).catch((e) => e)
    expect(error.message).toBe('E-mail ou senha incorretos')
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('http_networkFailure_becomesStatus0', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    const http = createHttp({ baseUrl: 'http://api.test/api', getToken: () => 'abc', fetch })
    const error = await http.get('/admin/pending').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(error.message).toBe('Não foi possível falar com o servidor')
  })

  it('http_errorWithoutJson_usesGenericMessage', async () => {
    const { http } = setup({ response: new Response('<html>', { status: 500 }) })
    const error = await http.get('/admin/pending').catch((e) => e)
    expect(error.status).toBe(500)
    expect(error.message).toBe('O servidor teve um problema. Tente de novo em instantes.')
    expect(error.fields).toEqual({})
  })

  it('http_getBlob_returnsBlob', async () => {
    const { http } = setup({ response: new Response('img', { status: 200, headers: { 'Content-Type': 'image/jpeg' } }) })
    const blob = await http.getBlob('/files/documentos/a.jpg')
    expect(blob.size).toBe(3)
  })
})
