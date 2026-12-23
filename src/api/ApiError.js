// Erro de qualquer chamada ao servidor: `status` 0 quer dizer que o servidor não respondeu.
export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}
