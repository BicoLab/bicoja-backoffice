import { createFixtures } from './fixtures'
import { createHttp } from './http'
import { httpApi } from './httpApi'
import { mockApi } from './mockApi'

const DEFAULT_URL = 'http://localhost:8080/api'

// Escolhe a API pelo ambiente: `http` usa o backend de verdade; qualquer outro valor, a simulada.
export function createApi({ env = import.meta.env, getToken, onUnauthorized }) {
  if (env.VITE_API_MODE === 'http') {
    return httpApi(createHttp({ baseUrl: env.VITE_API_URL || DEFAULT_URL, getToken, onUnauthorized }))
  }
  return mockApi(createFixtures(), { getToken })
}
