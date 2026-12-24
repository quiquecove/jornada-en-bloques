import { describe, expect, it } from 'vitest'
import { datosIniciales, type Datos } from './datos'
import { cambioSemanal, previsionExamen, rachas, repartoSemanal, ultimasSemanas } from './metricas'
import type { TipoBloque } from './tipos'

/** Jueves. */
const HOY = '2026-12-24'

function con(...hechos: [fecha: string, minutos: number, tipo?: TipoBloque][]): Datos {
  return {
    ...datosIniciales(),
    hechos: hechos.map(([fecha, minutos, tipo = 'CERTIFICACION'], bloqueId) => ({ fecha, minutos, tipo, bloqueId })),
  }
}

describe('rachas', () => {
  it('el fin de semana no la corta y hoy aún puede faltar', () => {
    const datos = con(['2026-12-18', 50], ['2026-12-21', 50], ['2026-12-22', 50], ['2026-12-23', 50])
    expect(rachas(datos, HOY)).toEqual({ actual: 4, mejor: 4 })
  })

  it('un día laborable sin estudio la corta, y el trabajo no cuenta', () => {
    const datos = con(['2026-12-21', 50], ['2026-12-22', 60, 'TRABAJO'], ['2026-12-23', 50])
    expect(rachas(datos, HOY)).toEqual({ actual: 1, mejor: 1 })
  })

  it('sin historial es cero', () => {
    expect(rachas(con(), HOY)).toEqual({ actual: 0, mejor: 0 })
  })
})

describe('comparación semanal', () => {
  const datos = con(['2026-12-14', 60], ['2026-12-18', 100], ['2026-12-21', 90])

  it('la semana en curso se compara hasta el mismo día', () => {
    expect(cambioSemanal(datos, HOY, HOY)).toBe(30)
  })

  it('una semana pasada se compara entera', () => {
    expect(cambioSemanal(datos, '2026-12-16', HOY)).toBe(160)
  })
})

it('las últimas semanas acaban en la actual', () => {
  const semanas = ultimasSemanas(con(['2026-12-20', 40], ['2026-12-21', 50, 'HOMELAB']), HOY, 2)
  expect(semanas).toEqual([
    { fecha: '2026-12-14', CERTIFICACION: 40, HOMELAB: 0 },
    { fecha: '2026-12-21', CERTIFICACION: 0, HOMELAB: 50 },
  ])
})

it('el reparto suma cada tipo solo en su semana', () => {
  const datos = con(['2026-12-20', 40], ['2026-12-21', 60, 'TRABAJO'], ['2026-12-22', 30, 'TRABAJO'], ['2026-12-27', 50])
  expect(repartoSemanal(datos, HOY)).toEqual({ TRABAJO: 90, CERTIFICACION: 50 })
})

describe('previsión del examen', () => {
  const conExamen = (datos: Datos, examen: string | null) => ({ ...datos, ajustes: { ...datos.ajustes, examen } })

  it('usa solo semanas completas desde que se empezó', () => {
    const datos = con(['2026-12-08', 300], ['2026-12-15', 500], ['2026-12-22', 999])
    expect(previsionExamen(conExamen(datos, '2027-01-07'), HOY)).toEqual({ dias: 14, ritmo: 400, previstos: 800 })
  })

  it('sin semanas completas no inventa un ritmo', () => {
    expect(previsionExamen(conExamen(con(['2026-12-22', 50]), HOY), HOY)).toEqual({ dias: 0, ritmo: null, previstos: null })
  })

  it('no hay previsión sin fecha o si ya pasó', () => {
    expect(previsionExamen(conExamen(con(), null), HOY)).toBeNull()
    expect(previsionExamen(conExamen(con(), '2026-12-23'), HOY)).toBeNull()
  })
})
