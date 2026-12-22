import type { Bloque, BloqueHorario, TipoBloque } from './tipos'
import { NOMBRES_TIPO, esDescanso } from './tipos'
import { NOMBRES_CARGA, NOMBRES_PREFERENCIA, PLAN_NORMAL, aplicarPlan, conTipo, type Plan } from './plan'
import { sumarDias, lunesDe } from './semana'
import { duracion } from './horario'
import { minutosReales, type Urgencia } from './urgencias'

export type BloqueGuardado = BloqueHorario & { id: number }

/** Copia el tipo y los minutos para que el historial no cambie al editar el horario. */
export interface BloqueHecho {
  fecha: string
  bloqueId: number
  tipo: TipoBloque
  minutos: number
}

/** Todo lo que guarda la app. Es también el formato de la copia de seguridad. */
export interface Datos {
  version: 4
  siguienteId: number
  horario: BloqueGuardado[]
  hechos: BloqueHecho[]
  /** Plan elegido por fecha; los días que faltan llevan el normal. */
  planes: Record<string, Plan>
  /** Bloques cambiados a mano un día: fecha, id del bloque y tipo. */
  cambios: Record<string, Record<string, TipoBloque>>
  urgencias: Urgencia[]
}

type FilaHorario = [titulo: string, tipo: TipoBloque, inicio: string, fin: string]

const HORARIO_RECOMENDADO: FilaHorario[] = [
  ['Trabajo', 'TRABAJO', '08:30', '09:00'],
  ['Daily', 'DAILY', '09:00', '09:30'],
  ['Pausa', 'PAUSA', '09:30', '09:40'],
  ['Trabajo', 'TRABAJO', '09:40', '10:40'],
  ['Pausa', 'PAUSA', '10:40', '10:55'],
  ['Certificación', 'CERTIFICACION', '10:55', '11:55'],
  ['Pausa', 'PAUSA', '11:55', '12:05'],
  ['Trabajo', 'TRABAJO', '12:05', '13:05'],
  ['Pausa', 'PAUSA', '13:05', '13:15'],
  ['Certificación', 'CERTIFICACION', '13:15', '14:05'],
  ['Comida', 'COMIDA', '14:05', '15:05'],
  ['Trabajo', 'TRABAJO', '15:05', '16:05'],
  ['Pausa', 'PAUSA', '16:05', '16:15'],
  ['Homelab', 'HOMELAB', '16:15', '17:05'],
  ['Pausa', 'PAUSA', '17:05', '17:10'],
  ['Certificación', 'CERTIFICACION', '17:10', '18:00'],
]

/** Horario de partida hasta la versión 2, para reconocer a quien no lo haya tocado. */
const HORARIO_ANTIGUO =
  'Trabajo 1 08:30,Pausa 09:30,Trabajo 2 09:40,Pausa 10:40,Trabajo 3 10:55,Pausa 11:55,Trabajo 4 12:05,Pausa 13:05,' +
  'Certificación Claude 13:15,Comida 14:05,Trabajo 5 15:05,Pausa 16:05,Homelab Kubernetes 16:15,Pausa 17:05,Trabajo 6 17:10'

/** Los bloques que empiezan a la misma hora que uno actual heredan su id y sus marcas. */
export function horarioRecomendado(actual: BloqueHorario[]): BloqueHorario[] {
  return HORARIO_RECOMENDADO.map(([titulo, tipo, inicio, fin]) => ({
    id: actual.find((b) => b.inicio === inicio)?.id ?? null,
    titulo,
    tipo,
    inicio,
    fin,
  }))
}

export function datosIniciales(): Datos {
  const vacios: Datos = {
    version: 4, siguienteId: 1, horario: [], hechos: [], planes: {}, cambios: {}, urgencias: [],
  }
  return guardarHorario(vacios, horarioRecomendado([]))
}

export function planDe(datos: Datos, fecha: string): Plan {
  return datos.planes[fecha] ?? PLAN_NORMAL
}

export function cambiarPlan(datos: Datos, fecha: string, plan: Plan): Datos {
  // Elegir un plan empieza el día de cero: descarta los bloques cambiados a mano.
  return { ...datos, planes: { ...datos.planes, [fecha]: plan }, cambios: { ...datos.cambios, [fecha]: {} } }
}

export function cambiarBloque(datos: Datos, fecha: string, id: number, tipo: TipoBloque): Datos {
  return { ...datos, cambios: { ...datos.cambios, [fecha]: { ...datos.cambios[fecha], [id]: tipo } } }
}

export function jornadaDe(datos: Datos, fecha: string): Bloque[] {
  const hechos = new Map(datos.hechos.filter((h) => h.fecha === fecha).map((h) => [h.bloqueId, h.tipo]))
  return aplicarPlan(datos.horario, planDe(datos, fecha)).map((bloque) => {
    if (esDescanso(bloque.tipo)) return { ...bloque, hecho: false }
    // Lo ya hecho no cambia de materia aunque después se cambie el plan del día.
    const tipo = hechos.get(bloque.id) ?? datos.cambios[fecha]?.[bloque.id] ?? bloque.tipo
    return { ...conTipo(datos.horario, bloque, tipo), hecho: hechos.has(bloque.id) }
  })
}

export function alternarHecho(datos: Datos, fecha: string, bloque: Bloque): Datos {
  const esEste = (h: BloqueHecho) => h.fecha === fecha && h.bloqueId === bloque.id
  const hechos = datos.hechos.filter((h) => !esEste(h))
  if (!bloque.hecho) {
    hechos.push({ fecha, bloqueId: bloque.id, tipo: bloque.tipo, minutos: minutosReales(datos, fecha, bloque) })
  }
  return { ...datos, hechos }
}

/** Devuelve el motivo por el que el horario no es válido, o null si lo es. */
export function errorEnHorario(bloques: BloqueHorario[]): string | null {
  if (bloques.length === 0) return 'El horario necesita al menos un bloque.'
  for (const bloque of bloques) {
    if (!bloque.titulo.trim()) return 'Cada bloque necesita un título.'
    if (duracion(bloque) === null) return `El bloque «${bloque.titulo}» debe empezar antes de terminar.`
  }
  const ordenados = porHora(bloques)
  for (const [i, actual] of ordenados.entries()) {
    const anterior = ordenados[i - 1]
    if (anterior && actual.inicio < anterior.fin) {
      return `«${actual.titulo}» (${actual.inicio}) empieza antes de que termine «${anterior.titulo}» (${anterior.fin}).`
    }
  }
  return null
}

function porHora<T extends BloqueHorario>(bloques: T[]): T[] {
  return bloques.toSorted((a, b) => a.inicio.localeCompare(b.inicio))
}

/** Los bloques que siguen conservan su id y, con él, sus marcas. */
export function guardarHorario(datos: Datos, bloques: BloqueHorario[]): Datos {
  let siguienteId = datos.siguienteId
  const horario = porHora(bloques).map(({ id, titulo, tipo, inicio, fin }) => ({
    id: id ?? siguienteId++,
    titulo: titulo.trim(),
    tipo,
    inicio,
    fin,
  }))
  return { ...datos, horario, siguienteId }
}

export interface DiaHistorial {
  fecha: string
  certificacion: number
  homelab: number
}

/** Minutos de estudio de cada día, de lunes a domingo, de la semana que contiene la fecha. */
export function historialSemanal(datos: Datos, fecha: string): DiaHistorial[] {
  const lunes = lunesDe(fecha)
  return Array.from({ length: 7 }, (_, i) => {
    const dia = sumarDias(lunes, i)
    const sumar = (tipo: TipoBloque) =>
      datos.hechos.filter((h) => h.fecha === dia && h.tipo === tipo).reduce((total, h) => total + h.minutos, 0)
    return { fecha: dia, certificacion: sumar('CERTIFICACION'), homelab: sumar('HOMELAB') }
  })
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null
const esId = (valor: unknown) => Number.isInteger(valor)
const esTipo = (valor: unknown) => typeof valor === 'string' && Object.hasOwn(NOMBRES_TIPO, valor)
const esHora = (valor: unknown) => typeof valor === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor)
const esFecha = (valor: unknown) => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)

const esPlan = (valor: unknown) =>
  esObjeto(valor) &&
  Object.hasOwn(NOMBRES_CARGA, String(valor.carga)) &&
  Object.hasOwn(NOMBRES_PREFERENCIA, String(valor.preferencia))

/** Lleva los datos de versiones anteriores al formato actual, sin validarlos. */
function migrar(valor: unknown): unknown {
  if (!esObjeto(valor)) return valor
  let datos = valor
  if (datos.version === 1 && Array.isArray(datos.diasIntensos)) {
    const { diasIntensos, ...resto } = datos
    const plan: Plan = { carga: 'MUCHA', preferencia: 'EQUILIBRADO' }
    datos = { ...resto, version: 2, planes: Object.fromEntries((diasIntensos as unknown[]).map((fecha) => [fecha, plan])) }
  }
  if (datos.version === 2) datos = { ...datos, version: 3, cambios: {} }
  if (datos.version === 3) datos = { ...datos, version: 4, urgencias: [] }
  return datos
}

/** Lee el texto guardado o importado. Lanza un error si no son datos de esta app. */
export function leerDatos(texto: string): Datos {
  const original: unknown = JSON.parse(texto)
  const valor = migrar(original)
  const valido =
    esObjeto(valor) &&
    valor.version === 4 &&
    Array.isArray(valor.horario) &&
    valor.horario.every(
      (b) => esObjeto(b) && esId(b.id) && typeof b.titulo === 'string' && esTipo(b.tipo) && esHora(b.inicio) && esHora(b.fin),
    ) &&
    Array.isArray(valor.hechos) &&
    valor.hechos.every(
      (h) => esObjeto(h) && esFecha(h.fecha) && esId(h.bloqueId) && esTipo(h.tipo) && Number.isFinite(h.minutos),
    ) &&
    esObjeto(valor.planes) &&
    Object.entries(valor.planes).every(([fecha, plan]) => esFecha(fecha) && esPlan(plan)) &&
    esObjeto(valor.cambios) &&
    Object.entries(valor.cambios).every(
      ([fecha, cambios]) => esFecha(fecha) && esObjeto(cambios) && Object.values(cambios).every(esTipo),
    ) &&
    Array.isArray(valor.urgencias) &&
    valor.urgencias.every(
      (u) => esObjeto(u) && esFecha(u.fecha) && Number.isFinite(u.inicio) && (u.fin === null || Number.isFinite(u.fin)),
    )
  if (!valido) throw new Error('El archivo no es una copia de Jornada en bloques.')

  const datos = valor as unknown as Datos
  const error = errorEnHorario(datos.horario)
  if (error) throw new Error(error)

  // Se recalcula para que un archivo editado a mano no pueda repetir ids.
  const ids = [...datos.horario.map((b) => b.id), ...datos.hechos.map((h) => h.bloqueId)]
  if (new Set(datos.horario.map((b) => b.id)).size !== datos.horario.length) {
    throw new Error('El archivo tiene bloques repetidos.')
  }
  const leidos = { ...datos, horario: porHora(datos.horario), siguienteId: Math.max(...ids) + 1 }
  const sinTocar = leidos.horario.map((b) => `${b.titulo} ${b.inicio}`).join() === HORARIO_ANTIGUO
  return sinTocar ? guardarHorario(leidos, horarioRecomendado(leidos.horario)) : leidos
}
