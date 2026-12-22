export type TipoBloque = 'TRABAJO' | 'DAILY' | 'CERTIFICACION' | 'HOMELAB' | 'PAUSA' | 'COMIDA'

/** Los descansos no se marcan como hechos. */
export const esDescanso = (tipo: TipoBloque) => tipo === 'PAUSA' || tipo === 'COMIDA'

export const esEstudio = (tipo: TipoBloque) => tipo === 'CERTIFICACION' || tipo === 'HOMELAB'

export const NOMBRES_TIPO: Record<TipoBloque, string> = {
  TRABAJO: 'Trabajo',
  DAILY: 'Daily',
  CERTIFICACION: 'Certificación',
  HOMELAB: 'Homelab',
  PAUSA: 'Pausa',
  COMIDA: 'Comida',
}

/** Bloque del horario al editarlo; los nuevos aún no tienen id. */
export interface BloqueHorario {
  id: number | null
  titulo: string
  tipo: TipoBloque
  /** Hora local en formato HH:mm, incluida en el bloque. */
  inicio: string
  /** Hora local en formato HH:mm, excluida del bloque. */
  fin: string
}

/** Bloque de un día concreto, con el modo del día ya aplicado. */
export interface Bloque extends BloqueHorario {
  id: number
  hecho: boolean
}
