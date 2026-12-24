import { describe, expect, it } from 'vitest'
import {
  alternarHecho, cambiarAjustes, cambiarBloque, cambiarPlan, datosIniciales, errorEnHorario, guardarHorario, jornadaDe, leerDatos, moverEnElDia, planDe,
  recuperarOrden,
  type Datos,
} from './datos'
import { AJUSTES_INICIALES } from './ajustes'
import { duracion } from './horario'
import { diasDeSemana } from './metricas'
import type { Plan } from './plan'
import type { BloqueHorario } from './tipos'

const LUNES = '2026-12-21'
const MARTES = '2026-12-22'
const CERTIFICACION = 10
const HOMELAB = 14
const MUCHO_TRABAJO: Plan = { carga: 'MUCHA', preferencia: 'EQUILIBRADO' }

function alternar(datos: Datos, fecha: string, id: number): Datos {
  return alternarHecho(datos, fecha, jornadaDe(datos, fecha).find((b) => b.id === id)!)
}
const buscar = (datos: Datos, fecha: string, id: number) => jornadaDe(datos, fecha).find((b) => b.id === id)
const nuevo = (titulo: string, inicio: string, fin: string): BloqueHorario => ({ id: null, titulo, tipo: 'TRABAJO', inicio, fin })

describe('horario inicial', () => {
  it('cubre de 8:30 a 18:00 sin huecos y respeta las duraciones', () => {
    const { horario } = datosIniciales()
    expect(horario[0]?.inicio).toBe('08:30')
    expect(horario.at(-1)?.fin).toBe('18:00')
    horario.slice(1).forEach((b, i) => expect(b.inicio).toBe(horario[i]?.fin))
    for (const b of horario) {
      const [min, max] = b.tipo === 'PAUSA' ? [5, 15] : b.tipo === 'COMIDA' ? [60, 60] : b.inicio < '09:30' ? [30, 30] : [50, 65]
      expect(duracion(b)).toBeGreaterThanOrEqual(min!)
      expect(duracion(b)).toBeLessThanOrEqual(max!)
    }
  })
})

describe('marcar bloques', () => {
  it('solo afecta a ese bloque y ese día, y se puede deshacer', () => {
    const marcado = alternar(datosIniciales(), LUNES, 1)
    expect(buscar(marcado, LUNES, 1)?.hecho).toBe(true)
    expect(buscar(marcado, LUNES, 3)?.hecho).toBe(false)
    expect(buscar(marcado, MARTES, 1)?.hecho).toBe(false)
    expect(alternar(marcado, LUNES, 1).hechos).toEqual([])
  })
})

describe('plan del día', () => {
  it('cambia solo ese día', () => {
    const datos = cambiarPlan(datosIniciales(), MARTES, { carga: 'POCA', preferencia: 'CERTIFICACION' })
    expect(buscar(datos, MARTES, HOMELAB)).toMatchObject({ tipo: 'CERTIFICACION', titulo: 'Certificación' })
    expect(buscar(datos, LUNES, HOMELAB)?.tipo).toBe('HOMELAB')
  })

  it('lo ya hecho conserva su materia al cambiar de plan', () => {
    const marcado = alternar(datosIniciales(), MARTES, HOMELAB)
    const datos = cambiarPlan(marcado, MARTES, MUCHO_TRABAJO)
    expect(buscar(datos, MARTES, HOMELAB)).toMatchObject({ tipo: 'HOMELAB', hecho: true })
    expect(diasDeSemana(datos, MARTES)[1]).toMatchObject({ HOMELAB: 50 })
  })
})

describe('pasar un bloque a otra materia', () => {
  const TRABAJO = 4

  it('afecta solo a ese día y cuenta en el historial', () => {
    const datos = cambiarBloque(datosIniciales(), MARTES, TRABAJO, 'CERTIFICACION')
    expect(buscar(datos, MARTES, TRABAJO)).toMatchObject({ tipo: 'CERTIFICACION', titulo: 'Certificación' })
    expect(buscar(datos, LUNES, TRABAJO)?.tipo).toBe('TRABAJO')
    expect(diasDeSemana(alternar(datos, MARTES, TRABAJO), MARTES)[1]).toMatchObject({ CERTIFICACION: 60 })
  })

  it('elegir un plan descarta los cambios a mano', () => {
    const datos = cambiarBloque(datosIniciales(), MARTES, TRABAJO, 'CERTIFICACION')
    expect(buscar(cambiarPlan(datos, MARTES, MUCHO_TRABAJO), MARTES, TRABAJO)?.tipo).toBe('TRABAJO')
  })
})

describe('mover bloques un día', () => {
  const horas = (datos: Datos, fecha: string) => jornadaDe(datos, fecha).map((b) => `${b.id} ${b.inicio}`)
  const inicial = datosIniciales()
  const movidos = moverEnElDia(alternar(inicial, MARTES, 6), MARTES, 6, -1)

  it('cambia solo ese día, conserva la marca y se puede deshacer', () => {
    expect(horas(movidos, MARTES).slice(3, 6)).toEqual(['6 09:40', '5 10:40', '4 10:55'])
    expect(buscar(movidos, MARTES, 6)?.hecho).toBe(true)
    expect(horas(movidos, LUNES)).toEqual(horas(inicial, LUNES))
    expect(horas(recuperarOrden(movidos, MARTES), MARTES)).toEqual(horas(inicial, MARTES))
    expect(leerDatos(JSON.stringify(movidos))).toEqual(movidos)
  })

  it('elegir un plan o editar el horario vuelve a sus horas', () => {
    expect(horas(cambiarPlan(movidos, MARTES, MUCHO_TRABAJO), MARTES)).toEqual(horas(inicial, MARTES))
    expect(horas(guardarHorario(movidos, movidos.horario), MARTES)).toEqual(horas(inicial, MARTES))
  })

  it('si las horas guardadas ya no encajan, manda el horario', () => {
    const datos = { ...inicial, horas: { [MARTES]: { 6: { inicio: '09:00', fin: '10:00' } } } }
    expect(horas(datos, MARTES)).toEqual(horas(inicial, MARTES))
  })
})

describe('guardar el horario', () => {
  it('ordena, conserva las marcas y no reutiliza ids', () => {
    const marcado = alternar(datosIniciales(), LUNES, 1)
    const datos = guardarHorario(marcado, [
      nuevo(' Repaso ', '10:00', '10:50'),
      { id: 1, titulo: 'Correo', tipo: 'TRABAJO', inicio: '09:00', fin: '10:00' },
    ])
    expect(jornadaDe(datos, LUNES).map((b) => [b.id, b.titulo, b.hecho])).toEqual([[1, 'Correo', true], [17, 'Repaso', false]])
    expect(datos.siguienteId).toBe(18)
  })

  it('explica por qué un horario no es válido', () => {
    expect(errorEnHorario([])).toMatch('al menos un bloque')
    expect(errorEnHorario([nuevo(' ', '09:00', '10:00')])).toMatch('título')
    expect(errorEnHorario([nuevo('A', '10:00', '10:00')])).toMatch('antes de terminar')
    expect(errorEnHorario([nuevo('B', '09:59', '11:00'), nuevo('A', '09:00', '10:00')])).toBe(
      '«B» (09:59) empieza antes de que termine «A» (10:00).',
    )
    expect(errorEnHorario([nuevo('A', '09:00', '10:00'), nuevo('B', '10:00', '11:00')])).toBeNull()
  })
})

describe('historial semanal', () => {
  it('suma solo estudio, de lunes a domingo, y no cambia al editar el horario', () => {
    let datos = datosIniciales()
    datos = alternar(datos, '2026-12-20', CERTIFICACION) // domingo anterior
    datos = alternar(datos, LUNES, CERTIFICACION)
    datos = alternar(datos, LUNES, 1) // trabajo
    datos = alternar(datos, '2026-12-27', HOMELAB) // domingo
    datos = alternar(datos, '2026-12-28', HOMELAB) // lunes siguiente
    datos = guardarHorario(datos, [nuevo('Otro', '09:00', '10:00')])

    for (const fecha of [LUNES, '2026-12-23', '2026-12-27']) {
      const semana = diasDeSemana(datos, fecha)
      expect(semana).toHaveLength(7)
      expect(semana[0]).toEqual({ fecha: LUNES, CERTIFICACION: 50, HOMELAB: 0 })
      expect(semana[6]).toEqual({ fecha: '2026-12-27', CERTIFICACION: 0, HOMELAB: 50 })
      expect(semana.reduce((t, d) => t + d.CERTIFICACION + d.HOMELAB, 0)).toBe(100)
    }
  })
})

describe('ajustes', () => {
  it('cambiar el nombre de una materia renombra sus bloques, salvo los que tienen nombre propio', () => {
    const inicial = datosIniciales()
    const conPropio = guardarHorario(inicial, inicial.horario.map((b) => (b.id === 6 ? { ...b, titulo: 'Repaso' } : b)))
    const nombres = { ...AJUSTES_INICIALES.nombres, CERTIFICACION: 'CKA' }
    const datos = cambiarAjustes(conPropio, { ...AJUSTES_INICIALES, nombres })
    expect(buscar(datos, LUNES, CERTIFICACION)?.titulo).toBe('CKA')
    expect(buscar(datos, LUNES, 6)?.titulo).toBe('Repaso')
  })

  it('los datos guardados antes de que existieran conservan todo y toman los iniciales', () => {
    const { ajustes: _, horas: __, ...anterior } = alternar(datosIniciales(), LUNES, CERTIFICACION)
    const datos = leerDatos(JSON.stringify(anterior))
    expect(datos).toEqual({ ...anterior, horas: {}, ajustes: AJUSTES_INICIALES })
  })

  it('un ajuste dañado no impide leer el resto', () => {
    const ajustes = {
      ...AJUSTES_INICIALES, paleta: 'X', metas: { CERTIFICACION: -5, HOMELAB: 90 }, examen: 'mañana', diasEstudio: [6, 0, 9],
    }
    expect(leerDatos(JSON.stringify({ ...datosIniciales(), ajustes })).ajustes).toEqual({
      ...AJUSTES_INICIALES, metas: { CERTIFICACION: 600, HOMELAB: 90 }, diasEstudio: [0, 6],
    })
  })
})

describe('copia de seguridad', () => {
  it('recupera lo que se exportó', () => {
    const datos = cambiarPlan(alternar(datosIniciales(), LUNES, 1), MARTES, MUCHO_TRABAJO)
    expect(leerDatos(JSON.stringify(datos))).toEqual(datos)
  })

  const antiguo = [
    ['Trabajo 1', 'TRABAJO', '08:30', '09:30'], ['Pausa', 'PAUSA', '09:30', '09:40'],
    ['Trabajo 2', 'TRABAJO', '09:40', '10:40'], ['Pausa', 'PAUSA', '10:40', '10:55'],
    ['Trabajo 3', 'TRABAJO', '10:55', '11:55'], ['Pausa', 'PAUSA', '11:55', '12:05'],
    ['Trabajo 4', 'TRABAJO', '12:05', '13:05'], ['Pausa', 'PAUSA', '13:05', '13:15'],
    ['Certificación Claude', 'CERTIFICACION', '13:15', '14:05'], ['Comida', 'COMIDA', '14:05', '15:05'],
    ['Trabajo 5', 'TRABAJO', '15:05', '16:05'], ['Pausa', 'PAUSA', '16:05', '16:15'],
    ['Homelab Kubernetes', 'HOMELAB', '16:15', '17:05'], ['Pausa', 'PAUSA', '17:05', '17:10'],
    ['Trabajo 6', 'TRABAJO', '17:10', '18:00'],
  ].map(([titulo, tipo, inicio, fin], i) => ({ id: i + 1, titulo, tipo, inicio, fin }))
  const hechos = [{ fecha: LUNES, bloqueId: 9, tipo: 'CERTIFICACION', minutos: 50 }]
  const v1 = { version: 1, siguienteId: 16, horario: antiguo, hechos, diasIntensos: [MARTES] }

  it('actualiza el horario antiguo sin tocar y conserva marcas y planes', () => {
    const datos = leerDatos(JSON.stringify(v1))
    expect(datos.horario.map((b) => b.inicio)).toEqual(datosIniciales().horario.map((b) => b.inicio))
    expect(new Set(datos.horario.map((b) => b.id)).size).toBe(16)
    expect(buscar(datos, LUNES, 9)).toMatchObject({ inicio: '13:15', hecho: true })
    expect(planDe(datos, MARTES)).toEqual(MUCHO_TRABAJO)
  })

  it('respeta un horario antiguo que se había editado', () => {
    const editado = antiguo.map((b) => (b.id === 1 ? { ...b, titulo: 'Correo' } : b))
    const { diasIntensos: _, ...resto } = v1
    expect(leerDatos(JSON.stringify({ ...resto, version: 2, planes: {}, horario: editado })).horario).toEqual(editado)
  })

  it('rechaza archivos que no son una copia válida', () => {
    const { horario, ...resto } = datosIniciales()
    expect(() => leerDatos('hola')).toThrow()
    expect(() => leerDatos('{}')).toThrow('no es una copia')
    expect(() => leerDatos(JSON.stringify({ ...resto, horario: [{ ...horario[0], inicio: '25:00' }] }))).toThrow('no es una copia')
    expect(() => leerDatos(JSON.stringify({ ...resto, horario: [horario[0], { ...horario[1], id: 1 }] }))).toThrow('repetidos')
  })
})
