// O `api` de verdade: cada função chama um endpoint do contrato (docs/API.md do backend).
export function httpApi(http) {
  return {
    login: (email, password) => http.post('/auth/login', { email, password }),
    me: () => http.get('/me'),
    pending: () => http.get('/admin/pending'),
    users: ({ status, works, page } = {}) => http.get('/admin/users', { status, works, page }),
    user: (id) => http.get(`/admin/users/${id}`),
    approveUser: (id) => http.post(`/admin/users/${id}/approve`),
    rejectUser: (id, reason) => http.post(`/admin/users/${id}/reject`, { reason }),
    suspendUser: (id, days, reason) => http.post(`/admin/users/${id}/suspend`, { days, reason }),
    suspensions: () => http.get('/admin/suspensions'),
    revokeSuspension: (id) => http.post(`/admin/suspensions/${id}/revoke`),
    reports: ({ status, page } = {}) => http.get('/admin/reports', { status, page }),
    report: (id) => http.get(`/admin/reports/${id}`),
    decideReport: (id, decision) => http.post(`/admin/reports/${id}/decide`, { decision }),
    disputes: ({ status, page } = {}) => http.get('/admin/disputes', { status, page }),
    decideDispute: (id, decision, note) => http.post(`/admin/disputes/${id}/decide`, { decision, note }),
    jobs: ({ status, page } = {}) => http.get('/admin/jobs', { status, page }),
    job: (id) => http.get(`/admin/jobs/${id}`),
    payments: ({ type, page } = {}) => http.get('/admin/payments', { type, page }),
    async fileUrl(key) {
      return URL.createObjectURL(await http.getBlob(`/files/${key}`))
    },
  }
}
