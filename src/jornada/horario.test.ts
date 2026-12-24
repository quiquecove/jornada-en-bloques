import { describe, expect, it } from 'vitest'
import { cambiarTipo, cambiarTitulo, crearBloque, duracion, intercambiarConSiguiente, moverBloque } from './horario'
import type { BloqueHorario } from './tipos'

const bloque = (inicio: string, fin: string): BloqueHorario => ({ id: 1, titulo: 'A', tipo: 'TRABAJO', inicio, fin })

describe('duracion', () => {
  it.each([
    ['08:30', '09:35', 65],
    ['09:00', '09:00', null],
    ['10:00', '09:00', null],
    ['', '09:00', null],
  ])('de %s a %s: %s', (inicio, fin, minutos) => {
    expect(duracion(bloque(inicio, fin))).toBe(minutos)
  })
})

describe('crearBloque', () => {
  it('empieza donde acaba el último, aunque no estén ordenados', () => {
    expect(crearBloque([bloque('17:10', '18:00'), bloque('08:30', '09:30')])).toMatchObject({
      id: null, inicio: '18:00', fin: '18:50',
    })
  })

  it('sin bloques empieza a las 8:30', () => {
    expect(crearBloque([])).toMatchObject({ inicio: '08:30', fin: '09:20' })
  })

  it('no pasa de medianoche', () => {
    expect(crearBloque([bloque('22:00', '23:30')])).toMatchObject({ inicio: '23:30', fin: '23:59' })
  })
})

describe('intercambiarConSiguiente', () => {
  const horario = [bloque('08:30', '09:30'), bloque('09:40', '10:00'), bloque('10:00', '11:00')]

  it('conserva las duraciones, el hueco y el resto del horario', () => {
    expect(intercambiarConSiguiente(horario, 0)?.map((b) => [b.inicio, b.fin])).toEqual([
      ['08:30', '08:50'],
      ['09:00', '10:00'],
      ['10:00', '11:00'],
    ])
  })

  it('no hace nada en el último, sin horas o con bloques solapados', () => {
    expect(intercambiarConSiguiente(horario, 2)).toBeNull()
    expect(intercambiarConSiguiente([bloque('', '09:00'), bloque('09:00', '10:00')], 0)).toBeNull()
    expect(intercambiarConSiguiente([bloque('08:30', '09:30'), bloque('09:00', '10:00')], 0)).toBeNull()
  })
})

describe('tipo y nombre', () => {
  it('el nombre sigue al tipo elegido, también en un bloque nuevo', () => {
    expect(cambiarTipo('CERTIFICACION')).toEqual({ tipo: 'CERTIFICACION', titulo: 'Certificación' })
    expect(crearBloque([])).toMatchObject({ tipo: 'TRABAJO', titulo: 'Trabajo' })
  })

  it('escribir el nombre de un tipo lo selecciona y un nombre propio lo conserva', () => {
    const trabajo = bloque('08:30', '09:30')
    expect(cambiarTitulo(trabajo, 'pausa ')).toEqual({ tipo: 'PAUSA', titulo: 'pausa ' })
    expect(cambiarTitulo(trabajo, 'Correo')).toEqual({ tipo: 'TRABAJO', titulo: 'Correo' })
  })
})

describe('moverBloque', () => {
  const con = (tipo: BloqueHorario['tipo'], inicio: string, fin: string): BloqueHorario => ({ id: 1, titulo: '', tipo, inicio, fin })
  const horario = [
    con('TRABAJO', '09:00', '10:00'), con('PAUSA', '10:00', '10:10'), con('CERTIFICACION', '10:10', '11:00'),
    con('COMIDA', '11:05', '12:00'),
  ]
  const resumen = (bloques: BloqueHorario[] | null) => bloques?.map((b) => `${b.tipo[0]} ${b.inicio}-${b.fin}`)

  it('salta la pausa, que sigue entre los dos, y conserva duraciones y huecos', () => {
    const movido = ['C 09:00-09:50', 'P 09:50-10:00', 'T 10:00-11:00', 'C 11:05-12:00']
    expect(resumen(moverBloque(horario, 2, -1))).toEqual(movido)
    expect(resumen(moverBloque(horario, 0, 1))).toEqual(movido)
  })

  it('una pausa se cambia por el bloque de al lado', () => {
    expect(resumen(moverBloque(horario, 1, 1))).toEqual(['T 09:00-10:00', 'C 10:00-10:50', 'P 10:50-11:00', 'C 11:05-12:00'])
  })

  it('no hace nada en los extremos ni con un bloque que no existe', () => {
    expect(moverBloque(horario, 0, -1)).toBeNull()
    expect(moverBloque(horario, 3, 1)).toBeNull()
  })
})
