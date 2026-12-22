import type { Bloque } from './tipos'

export type EstadoJornada =
  | { tipo: 'en-bloque'; bloque: Bloque; siguiente: Bloque | null; segundosRestantes: number }
  | { tipo: 'en-espera'; siguiente: Bloque; segundosRestantes: number }
  | { tipo: 'terminada' }

/** Convierte "HH:mm" en segundos desde medianoche. */
export function horaASegundos(hora: string): number {
  const [horas = 0, minutos = 0] = hora.split(':').map(Number)
  return horas * 3600 + minutos * 60
}

export function segundosDelDia(fecha: Date): number {
  return fecha.getHours() * 3600 + fecha.getMinutes() * 60 + fecha.getSeconds()
}

/** Fecha local en formato yyyy-MM-dd. toISOString() no sirve: da la fecha en UTC. */
export function fechaLocal(fecha: Date): string {
  const dosCifras = (n: number) => String(n).padStart(2, '0')
  return `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`
}

/** Espera los bloques ordenados por hora de inicio. */
export function calcularEstado(bloques: Bloque[], ahora: Date): EstadoJornada {
  const segundos = segundosDelDia(ahora)

  // El primer bloque sin terminar es el actual o, si aún no ha empezado, el siguiente.
  const indice = bloques.findIndex((bloque) => segundos < horaASegundos(bloque.fin))
  const bloque = bloques[indice]
  if (!bloque) return { tipo: 'terminada' }

  const inicio = horaASegundos(bloque.inicio)
  if (segundos < inicio) {
    return { tipo: 'en-espera', siguiente: bloque, segundosRestantes: inicio - segundos }
  }

  return {
    tipo: 'en-bloque',
    bloque,
    siguiente: bloques[indice + 1] ?? null,
    segundosRestantes: horaASegundos(bloque.fin) - segundos,
  }
}

/** 125 -> "02:05"; a partir de una hora, 3725 -> "1:02:05". */
export function formatearDuracion(totalSegundos: number): string {
  const dosCifras = (n: number) => String(n).padStart(2, '0')
  const horas = Math.floor(totalSegundos / 3600)
  const minutos = Math.floor((totalSegundos % 3600) / 60)
  const segundos = totalSegundos % 60
  const resto = `${dosCifras(minutos)}:${dosCifras(segundos)}`
  return horas > 0 ? `${horas}:${resto}` : resto
}
