// Formatação de valores, datas e documentos para a interface (pt-BR, fuso de Cuiabá).

const ZONE = 'America/Cuiaba'

const moneyFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: ZONE, day: '2-digit', month: '2-digit', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: ZONE, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' })

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

export function money(value) {
  return moneyFormat.format(value)
}

export function date(iso) {
  const only = DATE_ONLY.exec(iso)
  if (only) return `${only[3]}/${only[2]}/${only[1]}`
  return dateFormat.format(new Date(iso))
}

export function time(iso) {
  const parts = timeFormat.formatToParts(new Date(iso))
  const get = (type) => parts.find((p) => p.type === type).value
  return `${Number(get('hour'))}h${get('minute')}`
}

export function dateTime(iso) {
  return `${date(iso)}, ${time(iso)}`
}

export function age(birthDate, today) {
  const [by, bm, bd] = birthDate.split('-').map(Number)
  const [ty, tm, td] = today.split('-').map(Number)
  const hadBirthday = tm > bm || (tm === bm && td >= bd)
  return ty - by - (hadBirthday ? 0 : 1)
}

export function cpfMasked(cpf) {
  const digits = cpf.replace(/\D/g, '')
  return `•••.${digits.slice(3, 6)}.${digits.slice(6, 9)}-••`
}

export function phone(digits) {
  const match = /^(\d{2})(\d{4,5})(\d{4})$/.exec(digits)
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : digits
}

export function initials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (words[0][0] + last).toUpperCase()
}

export const firstName = (name) => name.split(' ')[0]

// Nota com uma casa: 4.9 vira "4,9".
export const stars = (average) => average.toFixed(1).replace('.', ',')
