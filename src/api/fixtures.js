// Dados de demonstração do painel, com as pessoas e os casos de `painel-admin.html` (design system).
// `createFixtures()` devolve uma cópia nova a cada chamada: o mockApi altera esse estado em memória.

const REFERENCE_DAY = '2026-12-10'

function ageOn(birthDate, day) {
  const [by, bm, bd] = birthDate.split('-').map(Number)
  const [y, m, d] = day.split('-').map(Number)
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0)
}

const rating = (average, count, completedJobs = count) => ({ average, count, completedJobs })
const NONE = () => rating(null, 0, 0)

// [id, nome, bairro, habilidades, comoProfissional, comoContratante, status, desde, cpf, celular, e-mail, nascimento, extras]
const USER_ROWS = [
  ['u01', 'Joana da Silva', 'Popular', ['Limpeza', 'Bar e restaurante', 'Eventos'], rating(4.9, 23), rating(4.7, 8), 'APPROVED', '2026-10-02', '52998224725', '65991181188', 'joana.silva@exemplo.com', '1991-03-14'],
  ['u02', 'Cláudia Martins', 'Jardim das Flores', [], NONE(), rating(4.7, 8), 'APPROVED', '2026-10-05', '31860451209', '65992143080', 'claudia.m@exemplo.com', '1984-07-22'],
  ['u03', 'Juliano Alves', 'Centro', ['Bar e restaurante', 'Eventos'], rating(4.6, 6), rating(4.9, 23), 'APPROVED', '2026-10-09', '40721583640', '65993550912', 'juliano.alves@exemplo.com', '1990-01-03'],
  ['u04', 'Marcos Oliveira', 'Boa Esperança', ['Pintura', 'Ajudante de obra'], rating(4.8, 31), NONE(), 'APPROVED', '2026-10-11', '62287401931', '65994017724', 'marcos.pinturas@exemplo.com', '1982-09-19'],
  ['u05', 'Edson Ribeiro', 'Coxipó', ['Hidráulica', 'Elétrica'], rating(4.9, 17), rating(5, 1), 'APPROVED', '2026-10-14', '15392044786', '65998761203', 'edson.ribeiro@exemplo.com', '1975-11-08'],
  ['u06', 'Marlene Souza', 'Vila Operária', [], NONE(), rating(5, 4), 'APPROVED', '2026-10-20', '27411869352', '65996104455', 'marlene.souza@exemplo.com', '1968-05-30'],
  ['u07', 'Rosângela Pereira', 'São José', [], NONE(), rating(4.8, 12), 'APPROVED', '2026-10-21', '84530217618', '65997332810', 'rosangela.p@exemplo.com', '1979-02-12'],
  ['u08', 'Restaurante Sabor da Terra', 'Centro', [], NONE(), rating(4.6, 61), 'APPROVED', '2026-10-03', '39066120577', '6536241180', 'contato@sabordaterra.exemplo.com', '1980-04-17'],
  ['u09', 'Paulo Rocha', 'Jardim Itália', ['Jardinagem', 'Ajudante de obra'], rating(4.1, 12), NONE(), 'APPROVED', '2026-10-25', '71143092863', '65995126600', 'paulo.rocha@exemplo.com', '1993-06-27'],
  ['u10', 'Sandra Melo', 'Bandeirantes', [], NONE(), rating(3.9, 5), 'APPROVED', '2026-10-28', '56028731402', '65991883046', 'sandra.melo@exemplo.com', '1987-10-09'],
  ['u11', 'Bruno Teixeira', 'Pedra 90', ['Limpeza'], rating(4.4, 9), NONE(), 'APPROVED', '2026-11-01', '20874539014', '65992478831', 'bruno.t@exemplo.com', '1998-12-21'],
  ['u12', 'Carlos Mendes', 'CPA I', ['Mudança e carreto'], rating(3.6, 7), NONE(), 'APPROVED', '2026-11-04', '93201658470', '65999201157', 'carlos.mendes@exemplo.com', '1995-08-15'],
  ['u13', 'Tiago Ramos', 'Planalto', ['Montagem de móveis', 'Elétrica'], NONE(), NONE(), 'PENDING_REVIEW', '2026-12-10', '47123860507', '65992341188', 'tiago.ramos@exemplo.com', '1994-04-12', { docs: ['RG', 'SELFIE'], sentAt: '2026-12-10T05:10:00-04:00' }],
  ['u14', 'Bruna Costa', 'Duque de Caxias', [], NONE(), NONE(), 'PENDING_REVIEW', '2026-12-10', '38590417266', '65993775402', 'bruna.costa@exemplo.com', '2000-09-02', { docs: ['CNH', 'SELFIE'], sentAt: '2026-12-10T03:20:00-04:00' }],
  ['u15', 'Edson Lima', 'Tijucal', ['Pintura'], NONE(), NONE(), 'PENDING_REVIEW', '2026-12-09', '61477023958', '65996810034', 'edson.lima@exemplo.com', '1971-01-25', { docs: ['CNH', 'SELFIE'], sentAt: '2026-12-09T16:45:00-04:00', missingSelfie: true }],
  ['u16', 'Ana Paula Nunes', 'Morada do Ouro', ['Limpeza', 'Pets'], NONE(), NONE(), 'PENDING_REVIEW', '2026-12-08', '29753186043', '65991457790', 'anapaula.n@exemplo.com', '2009-06-11', { docs: ['RG', 'SELFIE'], sentAt: '2026-12-08T10:30:00-04:00' }],
  ['u17', 'Renato Dias', 'Porto', ['Jardinagem'], NONE(), NONE(), 'REJECTED', '2026-12-06', '12045987321', '65990526618', 'renato.dias@exemplo.com', '1989-03-04', { docs: ['RG', 'SELFIE'], sentAt: '2026-12-06T11:00:00-04:00', reason: 'A foto do documento está cortada.' }],
]

function buildUser(row) {
  const [id, name, neighborhood, skills, asProfessional, asClient, status, since, cpf, phone, email, birthDate, extra = {}] = row
  const slug = name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const sentAt = extra.sentAt ?? `${since}T09:00:00-04:00`
  const docs = extra.docs ?? ['RG', 'SELFIE']
  return {
    id,
    name,
    cpf,
    birthDate,
    phone,
    email,
    address: { cep: '78000-000', street: `Rua do ${neighborhood}`, number: '100', complement: null, neighborhood, city: 'Cuiabá', state: 'MT' },
    status,
    rejectionReason: extra.reason ?? null,
    skills,
    createdAt: `${since}T09:00:00-04:00`,
    documents: docs.map((type) => ({
      type,
      fileKey: type === 'SELFIE' && extra.missingSelfie ? 'documentos/apagado.jpg' : `documentos/${slug}-${type.toLowerCase()}.jpg`,
      uploadedAt: sentAt,
    })),
    documentsSentAt: extra.sentAt ?? null,
    asProfessional,
    asClient,
  }
}

// [código, título, categoria, bairro, status, contratante, profissional, candidatos, preço, início, extras]
const JOB_ROWS = [
  ['S-20512', 'Faxina em casa de 3 quartos', 'Limpeza', 'Jardim das Flores', 'IN_PROGRESS', 'u02', 'u01', 1, 180, '2026-12-10T08:00:00-04:00', { checkin: { method: 'GPS', distanceMeters: 40, photoKey: null, photoStatus: null, at: '2026-12-10T08:02:00-04:00' } }],
  ['S-20518', 'Garçom para festa de aniversário', 'Bar e restaurante', 'Centro', 'OPEN', 'u03', null, 3, 150, '2026-12-10T18:00:00-04:00'],
  ['S-20520', 'Pintura do muro da frente', 'Pintura', 'Popular', 'OPEN', 'u01', null, 2, 220, '2026-12-13T07:00:00-04:00'],
  ['S-20509', 'Passar roupa', 'Limpeza', 'São José', 'HIRED', 'u07', 'u11', 1, 90, '2026-12-11T13:00:00-04:00'],
  ['S-20490', 'Faxina pós-obra', 'Limpeza', 'Vila Operária', 'DISPUTED', 'u06', 'u11', 1, 250, '2026-12-10T07:00:00-04:00'],
  ['S-20481', 'Corte de grama e limpeza do quintal', 'Jardinagem', 'Vila Operária', 'CANCELED', 'u06', 'u09', 1, 120, '2026-12-09T07:00:00-04:00'],
  ['S-20455', 'Conserto de torneira da cozinha', 'Hidráulica', 'Popular', 'COMPLETED', 'u01', 'u05', 1, 80, '2026-12-05T09:00:00-04:00', { checkin: { method: 'GPS', distanceMeters: 25, photoKey: null, photoStatus: null, at: '2026-12-05T08:55:00-04:00' } }],
  ['S-20377', 'Pintura de muro e portão', 'Pintura', 'Bandeirantes', 'COMPLETED', 'u10', 'u04', 1, 200, '2026-12-08T07:00:00-04:00', { checkin: { method: 'GPS', distanceMeters: 60, photoKey: null, photoStatus: null, at: '2026-12-08T06:58:00-04:00' } }],
  ['S-20430', 'Ajudante de cozinha no almoço', 'Bar e restaurante', 'Centro', 'COMPLETED', 'u08', 'u01', 1, 130, '2026-11-28T10:00:00-04:00', { checkin: { method: 'GPS', distanceMeters: 15, photoKey: null, photoStatus: null, at: '2026-11-28T09:51:00-04:00' } }],
  ['S-20398', 'Garçom no almoço de domingo', 'Bar e restaurante', 'Centro', 'COMPLETED', 'u03', 'u11', 1, 140, '2026-12-03T11:00:00-04:00'],
]

// Pagamento de cada pedido: [status, valor total, comissão]
const JOB_PAYMENTS = {
  'S-20512': ['HELD', 180, 9],
  'S-20509': ['HELD', 90, 4.5],
  'S-20490': ['HELD', 250, 12.5],
  'S-20481': ['REFUNDED', 120, 6],
  'S-20455': ['RELEASED', 80, 4],
  'S-20377': ['RELEASED', 200, 10],
  'S-20430': ['RELEASED', 130, 6.5],
  'S-20398': ['RELEASED', 140, 7],
}

function buildJob(row, users) {
  const [code, title, category, neighborhood, status, clientId, professionalId, applicantsCount, price, startsAt, extra = {}] = row
  const person = (id) => (id ? { id, name: users.find((u) => u.id === id).name } : null)
  const paid = JOB_PAYMENTS[code]
  return {
    id: `j-${code.slice(2)}`,
    code,
    title,
    category: { slug: category.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '-'), name: category },
    neighborhood,
    startsAt,
    deadlineAt: startsAt,
    price,
    status,
    description: `${title}, no bairro ${neighborhood}.`,
    tasks: [],
    lat: -15.6,
    lng: -56.1,
    addressText: `Rua do ${neighborhood}, 100`,
    client: person(clientId),
    hiredProfessional: person(professionalId),
    counterpartPhone: null,
    myRole: 'VIEWER',
    myApplication: null,
    payment: paid ? { id: `p-${code.slice(2)}`, status: paid[0], amount: paid[1], commission: paid[2], net: paid[1] - paid[2], pixCode: null, expiresAt: null } : null,
    checkin: extra.checkin ?? null,
    dispute: null,
    applicantsCount,
    reviews: status === 'COMPLETED' ? [{ stars: 5, comment: 'Tudo certo.', authorName: person(clientId).name, jobTitle: title, side: 'PROFESSIONAL', at: startsAt }] : [],
  }
}

// Linhas da tela Pagamentos: [momento, tipo, código do pedido, pessoa, valor, comissão, situação]
const PAYMENT_ROWS = [
  ['2026-12-10T08:03:00-04:00', 'HELD', 'S-20512', 'u02', 180, null, 'HELD'],
  ['2026-12-09T18:20:00-04:00', 'HELD', 'S-20509', 'u07', 90, null, 'HELD'],
  ['2026-12-09T11:00:00-04:00', 'HELD', 'S-20490', 'u06', 250, null, 'HELD'],
  ['2026-12-09T10:12:00-04:00', 'REFUND', 'S-20481', 'u06', 120, null, 'REFUNDED'],
  ['2026-12-08T15:30:00-04:00', 'RELEASED', 'S-20377', 'u04', 190, 10, 'RELEASED'],
  ['2026-12-07T20:05:00-04:00', 'WITHDRAWAL', null, 'u04', 340, null, 'PAID'],
  ['2026-12-05T11:05:00-04:00', 'RELEASED', 'S-20455', 'u05', 76, 4, 'RELEASED'],
  ['2026-12-03T09:40:00-04:00', 'WITHDRAWAL', null, 'u01', 117, null, 'PROCESSING'],
]

export function createFixtures() {
  const users = USER_ROWS.map(buildUser)
  const jobs = JOB_ROWS.map((row) => buildJob(row, users))
  const who = (id) => ({ id, name: users.find((u) => u.id === id).name })
  const jobByCode = (code) => jobs.find((j) => j.code === code)

  const payments = PAYMENT_ROWS.map(([at, type, code, userId, amount, commission, status]) => ({
    at,
    type,
    jobId: code ? jobByCode(code).id : null,
    jobCode: code,
    user: who(userId),
    amount,
    commission,
    status,
  }))

  const suspensions = [
    { id: 's-01', user: who('u09'), reason: 'Denúncia grave: ameaça à contratante (D-118).', startsAt: '2026-12-10T09:15:00-04:00', endsAt: null, origin: 'AUTOMATIC', createdBy: null, reportId: 'r-118' },
    { id: 's-02', user: who('u12'), reason: 'Três faltas sem aviso em novembro.', startsAt: '2026-12-01T10:00:00-04:00', endsAt: '2026-12-31T23:59:00-04:00', origin: 'ADMIN', createdBy: { name: 'Lucas Faria' }, reportId: null },
  ]

  const reports = [
    { id: 'r-118', code: 'D-118', reported: { ...who('u09'), role: 'PROFESSIONAL' }, reporter: who('u06'), reason: 'THREAT', severity: 'SEVERE', jobCode: 'S-20481', createdAt: '2026-12-10T09:15:00-04:00', status: 'OPEN', automaticSuspension: true, description: 'Reclamei que ele chegou duas horas atrasado. Ele disse que sabia onde eu morava e que eu ia me arrepender.', reportedHistory: { previousReports: 0, completedJobs: 12, rating: 4.1 }, decision: null, decidedBy: null },
    { id: 'r-117', code: 'D-117', reported: { ...who('u10'), role: 'CLIENT' }, reporter: who('u04'), reason: 'OFF_LISTING_WORK', severity: 'MODERATE', jobCode: 'S-20377', createdAt: '2026-12-09T16:40:00-04:00', status: 'OPEN', automaticSuspension: false, description: 'O anúncio era pintar o muro. No local ela pediu para pintar também a garagem pelo mesmo valor e disse que daria nota baixa se eu recusasse.', reportedHistory: { previousReports: 1, completedJobs: 5, rating: 3.9 }, decision: null, decidedBy: null },
    { id: 'r-112', code: 'D-112', reported: { ...who('u03'), role: 'CLIENT' }, reporter: who('u11'), reason: 'LAST_MINUTE_CHANGE', severity: 'MINOR', jobCode: 'S-20398', createdAt: '2026-12-02T14:00:00-04:00', status: 'CLOSED', automaticSuspension: false, description: 'O horário mudou perto da hora combinada.', reportedHistory: { previousReports: 0, completedJobs: 29, rating: 4.9 }, decision: 'ARCHIVE', decidedBy: { name: 'Lucas Faria' } },
  ].map((r) => ({ ...r, jobId: jobByCode(r.jobCode).id, jobTitle: jobByCode(r.jobCode).title }))

  const disputes = [
    { id: 'd-031', code: 'C-031', jobCode: 'S-20490', reason: 'INCOMPLETE', description: 'Sem registro de chegada até 30 minutos depois do início.', professionalResponse: null, status: 'OPEN', decision: null, createdAt: '2026-12-10T07:35:00-04:00' },
  ].map((d) => ({ ...d, jobId: jobByCode(d.jobCode).id, jobTitle: jobByCode(d.jobCode).title }))

  return {
    admin: { id: 'a01', name: 'Lucas Faria', email: 'admin@bicoja.dev', phone: '65990000000', status: 'APPROVED', rejectionReason: null, canUseApp: true, canWork: false, admin: true, suspension: null },
    password: 'senha-demo-123',
    today: REFERENCE_DAY,
    users,
    jobs,
    payments,
    suspensions,
    reports,
    disputes,
    // Arquivos que o servidor não consegue entregar (apagados), para testar o quadro "Não foi possível carregar a imagem".
    missingFiles: ['documentos/apagado.jpg'],
    ageOn,
  }
}
