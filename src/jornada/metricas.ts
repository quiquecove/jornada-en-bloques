import type { Materia } from './ajustes'
import type { Datos } from './datos'
import { aFecha, lunesDe, sumarDias } from './semana'
import { esEstudio, type TipoBloque } from './tipos'

export type Estudio = Record<Materia, number>

export interface Periodo extends Estudio {
  /** Primer día del periodo. */
  fecha: string
}

export const totalEstudio = (estudio: Estudio) => estudio.CERTIFICACION + estudio.HOMELAB

/** Minutos de estudio entre dos fechas, ambas incluidas. */
export function estudioEntre(datos: Datos, desde: string, hasta: string): Estudio {
  const estudio: Estudio = { CERTIFICACION: 0, HOMELAB: 0 }
  for (const { fecha, tipo, minutos } of datos.hechos) {
    if (fecha >= desde && fecha <= hasta && (tipo === 'CERTIFICACION' || tipo === 'HOMELAB')) estudio[tipo] += minutos
  }
  return estudio
}

/** Los siete días, de lunes a domingo, de la semana que contiene la fecha. */
export function diasDeSemana(datos: Datos, fecha: string): Periodo[] {
  const lunes = lunesDe(fecha)
  return Array.from({ length: 7 }, (_, i) => {
    const dia = sumarDias(lunes, i)
    return { fecha: dia, ...estudioEntre(datos, dia, dia) }
  })
}

/** Las últimas semanas, de la más antigua a la que contiene la fecha. */
export function ultimasSemanas(datos: Datos, fecha: string, cantidad: number): Periodo[] {
  const lunes = lunesDe(fecha)
  return Array.from({ length: cantidad }, (_, i) => {
    const inicio = sumarDias(lunes, -7 * (cantidad - 1 - i))
    return { fecha: inicio, ...estudioEntre(datos, inicio, sumarDias(inicio, 6)) }
  })
}

/**
 * Diferencia de estudio con la semana anterior. En la semana en curso se compara
 * hasta el mismo día, porque a la actual aún le quedan días.
 */
export function cambioSemanal(datos: Datos, fecha: string, hoy: string): number {
  const lunes = lunesDe(fecha)
  const domingo = sumarDias(lunes, 6)
  const hasta = domingo < hoy ? domingo : hoy
  const actual = estudioEntre(datos, lunes, hasta)
  const anterior = estudioEntre(datos, sumarDias(lunes, -7), sumarDias(hasta, -7))
  return totalEstudio(actual) - totalEstudio(anterior)
}

/** Minutos hechos de cada tipo en la semana que contiene la fecha. */
export function repartoSemanal(datos: Datos, fecha: string): Partial<Record<TipoBloque, number>> {
  const lunes = lunesDe(fecha)
  const domingo = sumarDias(lunes, 6)
  const reparto: Partial<Record<TipoBloque, number>> = {}
  for (const hecho of datos.hechos) {
    if (hecho.fecha >= lunes && hecho.fecha <= domingo) reparto[hecho.tipo] = (reparto[hecho.tipo] ?? 0) + hecho.minutos
  }
  return reparto
}

const diasConEstudio = (datos: Datos) =>
  new Set(datos.hechos.filter((h) => esEstudio(h.tipo) && h.minutos > 0).map((h) => h.fecha))

/** Días de estudio seguidos. Los días libres suman si se estudia, pero no cortan la racha; hoy tampoco la corta. */
export function rachas(datos: Datos, hoy: string): { actual: number; mejor: number } {
  const dias = diasConEstudio(datos)
  const primero = [...dias].sort()[0]
  let actual = 0
  let mejor = 0
  if (!primero) return { actual, mejor }
  for (let dia = primero; dia <= hoy; dia = sumarDias(dia, 1)) {
    const diaSemana = (aFecha(dia).getDay() + 6) % 7
    if (dias.has(dia)) actual++
    else if (dia !== hoy && datos.ajustes.diasEstudio.includes(diaSemana)) actual = 0
    mejor = Math.max(mejor, actual)
  }
  return { actual, mejor }
}

const SEMANAS_DE_RITMO = 4

export interface PrevisionExamen {
  dias: number
  /** Minutos por semana en las últimas semanas completas, o null si aún no hay ninguna. */
  ritmo: number | null
  /** Minutos que se sumarán hasta el examen con ese ritmo. */
  previstos: number | null
}

/** Lo que falta para el examen, o null si no hay fecha o ya pasó. */
export function previsionExamen(datos: Datos, hoy: string): PrevisionExamen | null {
  const { examen } = datos.ajustes
  if (!examen || examen < hoy) return null
  // Se redondea porque los días de cambio de hora no duran 24 horas.
  const dias = Math.round((aFecha(examen).getTime() - aFecha(hoy).getTime()) / 86_400_000)

  const primero = datos.hechos.filter((h) => h.tipo === 'CERTIFICACION').map((h) => h.fecha).sort()[0]
  const completas = primero
    ? ultimasSemanas(datos, sumarDias(hoy, -7), SEMANAS_DE_RITMO).filter((s) => s.fecha >= lunesDe(primero))
    : []
  if (completas.length === 0) return { dias, ritmo: null, previstos: null }
  const ritmo = completas.reduce((suma, s) => suma + s.CERTIFICACION, 0) / completas.length
  return { dias, ritmo: Math.round(ritmo), previstos: Math.round((ritmo * dias) / 7) }
}
