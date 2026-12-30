import { describe, expect, it } from 'vitest'
import { age, cpfMasked, date, dateTime, money, phone } from './format'

describe('format', () => {
  it('money_formatsReais', () => {
    expect(money(220)).toBe('R$\u00a0220,00')
    expect(money(1234.5)).toBe('R$\u00a01.234,50')
  })

  it('dateTime_usesCuiabaTimeAndHourMark', () => {
    expect(dateTime('2026-12-13T07:00:00-04:00')).toBe('13/12/2026, 7h00')
    expect(dateTime('2026-12-13T18:05:00-03:00')).toBe('13/12/2026, 17h05')
  })

  it('date_formatsDayMonthYear', () => {
    expect(date('2026-12-13T07:00:00-04:00')).toBe('13/12/2026')
    expect(date('1991-03-14')).toBe('14/03/1991')
  })

  it('age_countsBirthdays', () => {
    expect(age('1991-03-14', '2026-12-21')).toBe(35)
    expect(age('2009-06-11', '2026-12-21')).toBe(17)
    expect(age('2000-12-22', '2026-12-21')).toBe(25)
  })

  it('cpfMasked_hidesFirstAndLastDigits', () => {
    expect(cpfMasked('52998224725')).toBe('•••.982.247-••')
    expect(cpfMasked('529.982.247-25')).toBe('•••.982.247-••')
  })

  it('phone_formatsMobileAndLandline', () => {
    expect(phone('65992341188')).toBe('(65) 99234-1188')
    expect(phone('6536241180')).toBe('(65) 3624-1180')
    expect(phone('123')).toBe('123')
  })
})
