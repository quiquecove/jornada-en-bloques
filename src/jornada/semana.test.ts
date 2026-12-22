import { describe, expect, it } from 'vitest'
import { formatearMinutos, sumarDias } from './semana'

describe('sumarDias', () => {
  it.each([
    ['2026-12-28', 7, '2027-01-04'],
    ['2027-01-04', -7, '2026-12-28'],
    ['2026-10-19', 7, '2026-10-26'], // cambio de hora en España
  ])('%s %i días -> %s', (fecha, dias, resultado) => {
    expect(sumarDias(fecha, dias)).toBe(resultado)
  })
})

describe('formatearMinutos', () => {
  it.each([
    [0, '–'],
    [50, '50 min'],
    [60, '1 h'],
    [100, '1 h 40 min'],
  ])('%i -> %s', (minutos, texto) => {
    expect(formatearMinutos(minutos)).toBe(texto)
  })
})
