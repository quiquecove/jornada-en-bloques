import { fechaLocal } from './estadoJornada'

/** Interpreta yyyy-MM-dd como día local. new Date(texto) lo tomaría como medianoche UTC. */
export function aFecha(texto: string): Date {
  const [anio = 0, mes = 1, dia = 1] = texto.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

export function sumarDias(texto: string, dias: number): string {
  const fecha = aFecha(texto)
  fecha.setDate(fecha.getDate() + dias)
  return fechaLocal(fecha)
}

/** 0 -> "–" o el texto que se indique, 50 -> "50 min", 60 -> "1 h", 100 -> "1 h 40 min". */
export function formatearMinutos(total: number, cero = '–'): string {
  if (total === 0) return cero
  const horas = Math.floor(total / 60)
  const minutos = total % 60
  return [horas > 0 && `${horas} h`, minutos > 0 && `${minutos} min`].filter(Boolean).join(' ')
}

/** Lunes de la semana que contiene la fecha. */
export function lunesDe(texto: string): string {
  const diasDesdeLunes = (aFecha(texto).getDay() + 6) % 7
  return sumarDias(texto, -diasDesdeLunes)
}
