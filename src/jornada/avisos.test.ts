import { describe, expect, it } from 'vitest'
import { avisoDeCambio } from './avisos'
import type { Bloque } from './tipos'

const bloques: Bloque[] = [
  { id: 1, titulo: 'Trabajo', tipo: 'TRABAJO', inicio: '08:30', fin: '09:30', hecho: false },
  { id: 2, titulo: 'Pausa', tipo: 'PAUSA', inicio: '09:30', fin: '09:40', hecho: false },
  { id: 3, titulo: 'Homelab', tipo: 'HOMELAB', inicio: '10:00', fin: '11:00', hecho: false },
]
const alas = (h: number, m: number, s = 0, dia = 22) => new Date(2026, 11, dia, h, m, s)

describe('avisoDeCambio', () => {
  it('no avisa dentro del mismo bloque', () => {
    expect(avisoDeCambio(bloques, alas(9, 0), alas(9, 0, 1))).toBeNull()
  })

  it('avisa al empezar la jornada y al pasar de un bloque a otro', () => {
    expect(avisoDeCambio(bloques, alas(8, 29, 59), alas(8, 30))).toEqual({
      titulo: 'Trabajo', cuerpo: 'Hasta las 09:30 (60 min)',
    })
    expect(avisoDeCambio(bloques, alas(9, 29, 59), alas(9, 30))).toEqual({
      titulo: 'Pausa', cuerpo: 'Hasta las 09:40 (10 min)',
    })
  })

  it('avisa al entrar en un hueco', () => {
    expect(avisoDeCambio(bloques, alas(9, 39, 59), alas(9, 40))).toEqual({
      titulo: 'Bloque terminado', cuerpo: 'Después: Homelab, a las 10:00',
    })
  })

  it('avisa al terminar la jornada', () => {
    expect(avisoDeCambio(bloques, alas(10, 59, 59), alas(11, 0))?.titulo).toBe('Jornada terminada')
  })

  it('tras suspender el equipo solo avisa del bloque actual', () => {
    expect(avisoDeCambio(bloques, alas(8, 45), alas(10, 15))?.titulo).toBe('Homelab')
  })

  it('no avisa al cambiar de día ni sin bloques', () => {
    expect(avisoDeCambio(bloques, alas(23, 59, 59), alas(0, 0, 0, 23))).toBeNull()
    expect(avisoDeCambio([], alas(9, 29, 59), alas(9, 30))).toBeNull()
  })
})
