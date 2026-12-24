import { NOMBRES_TIPO, esDescanso, esEstudio, type BloqueHorario, type TipoBloque } from './tipos'

export type Carga = 'POCA' | 'NORMAL' | 'MUCHA'
export type Preferencia = 'EQUILIBRADO' | 'CERTIFICACION' | 'HOMELAB'

/** Lo que se elige para un día concreto. */
export interface Plan {
  carga: Carga
  preferencia: Preferencia
}

export const PLAN_NORMAL: Plan = { carga: 'NORMAL', preferencia: 'EQUILIBRADO' }

export const NOMBRES_CARGA: Record<Carga, string> = {
  POCA: 'Poco',
  NORMAL: 'Normal',
  MUCHA: 'Mucho',
}

export const PREFERENCIAS: Preferencia[] = ['EQUILIBRADO', 'CERTIFICACION', 'HOMELAB']

/**
 * Bloques que siguen a la daily, en orden: T es trabajo y E, estudio.
 * El trabajo va repartido para revisar al agente entre bloques de estudio.
 * Con trabajo normal manda lo que diga el horario.
 */
const REPARTO: Record<Exclude<Carga, 'NORMAL'>, string> = {
  POCA: 'TEEEEEE',
  MUCHA: 'TTTETET',
}

/** En equilibrado, dos de cada tres bloques de estudio son de certificación. */
const EQUILIBRIO: TipoBloque[] = ['CERTIFICACION', 'CERTIFICACION', 'HOMELAB']

/** Adapta el horario al plan del día. No toca horas, descansos, la daily ni lo que va antes de ella. */
export function aplicarPlan<T extends BloqueHorario>(horario: T[], { carga, preferencia }: Plan, nombres = NOMBRES_TIPO): T[] {
  if (carga === 'NORMAL' && preferencia === 'EQUILIBRADO') return horario

  const daily = horario.findIndex((b) => b.tipo === 'DAILY')
  let posicion = 0
  let estudiados = 0

  return horario.map((bloque, i) => {
    if (i <= daily || esDescanso(bloque.tipo) || bloque.tipo === 'DAILY') return bloque

    const toca =
      carga === 'NORMAL' ? esEstudio(bloque.tipo) : REPARTO[carga][posicion++ % REPARTO[carga].length] === 'E'
    if (!toca) return conTipo(horario, bloque, 'TRABAJO', nombres)

    const equilibrado = EQUILIBRIO[estudiados++ % EQUILIBRIO.length]!
    return conTipo(horario, bloque, preferencia === 'EQUILIBRADO' ? equilibrado : preferencia, nombres)
  })
}

/** Cambia el tipo de un bloque y le da el nombre que ese tipo ya tiene en el horario. */
export function conTipo<T extends BloqueHorario>(horario: T[], bloque: T, tipo: TipoBloque, nombres = NOMBRES_TIPO): T {
  if (bloque.tipo === tipo) return bloque
  return { ...bloque, tipo, titulo: horario.find((b) => b.tipo === tipo)?.titulo ?? nombres[tipo] }
}
