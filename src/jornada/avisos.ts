import { calcularEstado, fechaLocal, type EstadoJornada } from './estadoJornada'
import { duracion } from './horario'
import type { Bloque } from './tipos'

export interface Aviso {
  titulo: string
  cuerpo: string
}

function clave(estado: EstadoJornada): string {
  switch (estado.tipo) {
    case 'en-bloque':
      return `bloque-${estado.bloque.id}`
    case 'en-espera':
      return `espera-${estado.siguiente.id}`
    case 'terminada':
      return 'terminada'
  }
}

/**
 * Aviso que toca si el paso del tiempo ha cambiado el bloque actual, o null.
 * Compara dos horas con los mismos bloques, así que editar el horario no avisa.
 */
export function avisoDeCambio(bloques: Bloque[], antes: Date, ahora: Date): Aviso | null {
  if (bloques.length === 0 || fechaLocal(antes) !== fechaLocal(ahora)) return null

  const estado = calcularEstado(bloques, ahora)
  if (clave(estado) === clave(calcularEstado(bloques, antes))) return null

  switch (estado.tipo) {
    case 'en-bloque':
      return {
        titulo: estado.bloque.titulo,
        cuerpo: `Hasta las ${estado.bloque.fin} (${duracion(estado.bloque)} min)`,
      }
    case 'en-espera':
      return {
        titulo: 'Bloque terminado',
        cuerpo: `Después: ${estado.siguiente.titulo}, a las ${estado.siguiente.inicio}`,
      }
    case 'terminada':
      return { titulo: 'Jornada terminada', cuerpo: 'Hasta mañana.' }
  }
}
