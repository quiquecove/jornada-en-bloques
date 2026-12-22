import { jornadaDe, type Datos } from './datos'
import { fechaLocal, horaASegundos, segundosDelDia } from './estadoJornada'
import { esEstudio, type Bloque, type TipoBloque } from './tipos'

/** Trabajo imprevisto que interrumpe la jornada. Las horas van en segundos desde medianoche. */
export interface Urgencia {
  fecha: string
  inicio: number
  /** null mientras sigue en marcha. */
  fin: number | null
}

/** Menos de un minuto se toma como un clic por error y no se guarda. */
const DURACION_MINIMA = 60

export function urgenciaActiva(datos: Datos, fecha: string): Urgencia | null {
  return datos.urgencias.find((u) => u.fecha === fecha && u.fin === null) ?? null
}

export function empezarUrgencia(datos: Datos, ahora: Date): Datos {
  const fecha = fechaLocal(ahora)
  if (urgenciaActiva(datos, fecha)) return datos
  return { ...datos, urgencias: [...datos.urgencias, { fecha, inicio: segundosDelDia(ahora), fin: null }] }
}

export function terminarUrgencia(datos: Datos, ahora: Date): Datos {
  const fecha = fechaLocal(ahora)
  const activa = urgenciaActiva(datos, fecha)
  if (!activa) return datos

  const fin = segundosDelDia(ahora)
  const resto = datos.urgencias.filter((u) => u !== activa)
  const urgencias = fin - activa.inicio < DURACION_MINIMA ? resto : [...resto, { ...activa, fin }]
  const nuevos = { ...datos, urgencias }

  // Un bloque marcado antes de terminar la urgencia se ajusta ahora, que ya se sabe cuánto duró.
  const bloques = new Map(jornadaDe(nuevos, fecha).map((b) => [b.id, b]))
  return {
    ...nuevos,
    hechos: nuevos.hechos.map((hecho) => {
      const bloque = hecho.fecha === fecha ? bloques.get(hecho.bloqueId) : undefined
      return bloque ? { ...hecho, minutos: minutosReales(nuevos, fecha, bloque) } : hecho
    }),
  }
}

/** Segundos del bloque ocupados por la urgencia. Si sigue en marcha, cuenta hasta el final del bloque. */
function solape(bloque: Bloque, { inicio, fin }: Urgencia): number {
  const finBloque = horaASegundos(bloque.fin)
  return Math.max(0, Math.min(finBloque, fin ?? finBloque) - Math.max(horaASegundos(bloque.inicio), inicio))
}

/** Duración del bloque; si es de estudio, sin el tiempo que se llevaron las urgencias. */
export function minutosReales(datos: Datos, fecha: string, bloque: Bloque): number {
  const total = horaASegundos(bloque.fin) - horaASegundos(bloque.inicio)
  if (!esEstudio(bloque.tipo)) return total / 60
  const perdido = datos.urgencias.filter((u) => u.fecha === fecha).reduce((suma, u) => suma + solape(bloque, u), 0)
  return Math.round((total - perdido) / 60)
}

export interface EstudioPerdido {
  materia: TipoBloque
  minutos: number
  /** Próximo bloque de trabajo que podría dedicarse a recuperarlo. */
  recuperable: Bloque | null
}

/** Estudio que se llevó una urgencia ya terminada, o null si no interrumpió ninguno. */
export function estudioPerdido(datos: Datos, urgencia: Urgencia): EstudioPerdido | null {
  const { fecha, fin } = urgencia
  if (fin === null) return null
  const bloques = jornadaDe(datos, fecha)
  const afectados = bloques.filter((b) => esEstudio(b.tipo) && solape(b, urgencia) > 0)
  const minutos = Math.round(afectados.reduce((suma, b) => suma + solape(b, urgencia), 0) / 60)
  if (!afectados[0] || minutos === 0) return null
  return {
    materia: afectados[0].tipo,
    minutos,
    recuperable: bloques.find((b) => b.tipo === 'TRABAJO' && !b.hecho && horaASegundos(b.inicio) >= fin) ?? null,
  }
}

/** Número de urgencias en esas fechas y minutos en total. */
export function resumenUrgencias(datos: Datos, fechas: string[]): { cantidad: number; minutos: number } {
  const urgencias = datos.urgencias.filter((u) => fechas.includes(u.fecha))
  // Una urgencia sin cerrar cuenta hasta el final de la jornada.
  const finJornada = horaASegundos(datos.horario.at(-1)?.fin ?? '00:00')
  const segundos = urgencias.reduce((suma, u) => suma + Math.max(0, (u.fin ?? finJornada) - u.inicio), 0)
  return { cantidad: urgencias.length, minutos: Math.round(segundos / 60) }
}
