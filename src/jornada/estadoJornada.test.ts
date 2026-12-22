import { describe, expect, it } from 'vitest'
import { calcularEstado, fechaLocal, formatearDuracion } from './estadoJornada'
import type { Bloque } from './tipos'

const trabajo: Bloque = { id: 1, titulo: 'Trabajo', tipo: 'TRABAJO', inicio: '08:30', fin: '09:30', hecho: false }
const pausa: Bloque = { id: 2, titulo: 'Pausa', tipo: 'PAUSA', inicio: '09:30', fin: '09:40', hecho: false }
const homelab: Bloque = { id: 3, titulo: 'Homelab', tipo: 'HOMELAB', inicio: '10:00', fin: '11:00', hecho: false }
const bloques = [trabajo, pausa, homelab]

const alas = (h: number, m: number, s = 0) => new Date(2026, 11, 22, h, m, s)

describe('calcularEstado', () => {
  it('antes de empezar cuenta hasta el primer bloque', () => {
    expect(calcularEstado(bloques, alas(8, 29, 50))).toEqual({
      tipo: 'en-espera', siguiente: trabajo, segundosRestantes: 10,
    })
  })

  it('incluye la hora de inicio', () => {
    expect(calcularEstado(bloques, alas(8, 30))).toEqual({
      tipo: 'en-bloque', bloque: trabajo, siguiente: pausa, segundosRestantes: 3600,
    })
  })

  it('agota el bloque hasta el último segundo', () => {
    expect(calcularEstado(bloques, alas(9, 29, 59))).toMatchObject({ bloque: trabajo, segundosRestantes: 1 })
  })

  it('en la hora compartida solo cuenta el bloque que empieza', () => {
    expect(calcularEstado(bloques, alas(9, 30))).toMatchObject({ bloque: pausa, segundosRestantes: 600 })
  })

  it('en un hueco espera al siguiente bloque', () => {
    expect(calcularEstado(bloques, alas(9, 45))).toEqual({
      tipo: 'en-espera', siguiente: homelab, segundosRestantes: 900,
    })
  })

  it('en el último bloque no hay siguiente', () => {
    expect(calcularEstado(bloques, alas(10, 30))).toMatchObject({ bloque: homelab, siguiente: null })
  })

  it('termina al acabar el último bloque', () => {
    expect(calcularEstado(bloques, alas(11, 0))).toEqual({ tipo: 'terminada' })
  })
})

describe('formatearDuracion', () => {
  it.each([
    [0, '00:00'],
    [125, '02:05'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [3725, '1:02:05'],
  ])('%i segundos -> %s', (segundos, texto) => {
    expect(formatearDuracion(segundos)).toBe(texto)
  })
})

describe('fechaLocal', () => {
  it('usa el día local, también junto a medianoche', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05')
    expect(fechaLocal(new Date(2026, 0, 5, 23, 55))).toBe('2026-01-05')
  })
})
