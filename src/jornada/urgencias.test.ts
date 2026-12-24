import { describe, expect, it } from 'vitest'
import { alternarHecho, datosIniciales, jornadaDe, type Datos } from './datos'
import { diasDeSemana } from './metricas'
import { empezarUrgencia, estudioPerdido, resumenUrgencias, terminarUrgencia, urgenciaActiva } from './urgencias'

const HOY = '2026-12-22'
const alas = (h: number, m: number, s = 0) => new Date(2026, 11, 22, h, m, s)
const durante = (datos: Datos, desde: Date, hasta: Date) => terminarUrgencia(empezarUrgencia(datos, desde), hasta)
const marcar = (datos: Datos, inicio: string) => alternarHecho(datos, HOY, jornadaDe(datos, HOY).find((b) => b.inicio === inicio)!)
const certificacion = (datos: Datos) => diasDeSemana(datos, HOY)[1]?.CERTIFICACION

// En el horario inicial hay certificación de 10:55 a 11:55 y trabajo de 12:05 a 13:05.
describe('urgencias', () => {
  it('solo hay una en marcha a la vez', () => {
    const datos = empezarUrgencia(empezarUrgencia(datosIniciales(), alas(11, 0)), alas(11, 5))
    expect(datos.urgencias).toEqual([{ fecha: HOY, inicio: 11 * 3600, fin: null }])
    expect(urgenciaActiva(datos, HOY)).not.toBeNull()
    expect(urgenciaActiva(terminarUrgencia(datos, alas(11, 20)), HOY)).toBeNull()
  })

  it('descarta un clic por error', () => {
    expect(durante(datosIniciales(), alas(11, 0), alas(11, 0, 30)).urgencias).toEqual([])
  })

  it('descuenta el tiempo del estudio, se marque después o antes de terminar', () => {
    const despues = marcar(durante(datosIniciales(), alas(11, 0), alas(11, 25)), '10:55')
    const antes = terminarUrgencia(marcar(empezarUrgencia(datosIniciales(), alas(11, 0)), '10:55'), alas(11, 25))
    expect(certificacion(despues)).toBe(35)
    expect(certificacion(antes)).toBe(35)
  })

  it('en un bloque de trabajo no descuenta nada', () => {
    const datos = marcar(durante(datosIniciales(), alas(12, 10), alas(12, 40)), '12:05')
    expect(datos.hechos[0]?.minutos).toBe(60)
    expect(estudioPerdido(datos, datos.urgencias[0]!)).toBeNull()
  })

  it('propone recuperar en el siguiente bloque de trabajo', () => {
    const datos = durante(datosIniciales(), alas(11, 25), alas(12, 0))
    expect(estudioPerdido(datos, datos.urgencias[0]!)).toMatchObject({
      materia: 'CERTIFICACION', minutos: 30, recuperable: { inicio: '12:05' },
    })
  })

  it('si no quedan bloques de trabajo, no hay dónde recuperar', () => {
    const datos = durante(datosIniciales(), alas(17, 20), alas(17, 40))
    expect(estudioPerdido(datos, datos.urgencias[0]!)).toMatchObject({ minutos: 20, recuperable: null })
  })

  it('resume las de la semana y cierra al final de la jornada las olvidadas', () => {
    const datos = empezarUrgencia(durante(datosIniciales(), alas(11, 0), alas(11, 25)), alas(17, 30))
    expect(resumenUrgencias(datos, [HOY])).toEqual({ cantidad: 2, minutos: 55 })
    expect(resumenUrgencias(datos, ['2026-12-23'])).toEqual({ cantidad: 0, minutos: 0 })
  })
})
