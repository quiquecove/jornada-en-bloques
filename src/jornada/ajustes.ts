import { NOMBRES_TIPO, type TipoBloque } from './tipos'

export type Materia = 'CERTIFICACION' | 'HOMELAB'
export const MATERIAS: Materia[] = ['CERTIFICACION', 'HOMELAB']

export const APARIENCIAS = { AUTO: 'Como el sistema', CLARA: 'Clara', OSCURA: 'Oscura' }
export const PALETAS = { BLOQUES: 'Bloques', PLANO: 'Plano', CIRUELA: 'Ciruela', MAR: 'Mar' }
export type Apariencia = keyof typeof APARIENCIAS
export type Paleta = keyof typeof PALETAS

export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const LARGO_NOMBRE = 20
export const META_MAXIMA = 40 * 60

export interface Ajustes {
  apariencia: Apariencia
  paleta: Paleta
  nombres: Record<Materia, string>
  /** Minutos por semana. Con 0, la materia no tiene meta. */
  metas: Record<Materia, number>
  /** Fecha del examen de la primera materia, en formato yyyy-MM-dd. */
  examen: string | null
  /** Días que cuentan para la racha: 0 es lunes y 6, domingo. */
  diasEstudio: number[]
  /** Si la cuenta atrás muestra segundos. */
  segundos: boolean
}

export const AJUSTES_INICIALES: Ajustes = {
  apariencia: 'AUTO',
  paleta: 'BLOQUES',
  nombres: { CERTIFICACION: NOMBRES_TIPO.CERTIFICACION, HOMELAB: NOMBRES_TIPO.HOMELAB },
  metas: { CERTIFICACION: 10 * 60, HOMELAB: 4 * 60 },
  examen: null,
  diasEstudio: [0, 1, 2, 3, 4],
  segundos: true,
}

/** Nombre de cada tipo de bloque, con los que se hayan personalizado. */
export function nombresDe(ajustes: Ajustes): Record<TipoBloque, string> {
  return { ...NOMBRES_TIPO, ...ajustes.nombres }
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null

/** Un ajuste que falta o no es válido toma su valor inicial: nunca debe costar el historial. */
export function leerAjustes(valor: unknown): Ajustes {
  const leido = esObjeto(valor) ? valor : {}
  const inicial = AJUSTES_INICIALES
  const nombres = esObjeto(leido.nombres) ? leido.nombres : {}
  const metas = esObjeto(leido.metas) ? leido.metas : {}

  const nombre = (materia: Materia) => {
    const texto = nombres[materia]
    return (typeof texto === 'string' && texto.trim().slice(0, LARGO_NOMBRE)) || inicial.nombres[materia]
  }
  const meta = (materia: Materia) => {
    const minutos = metas[materia]
    return typeof minutos === 'number' && minutos >= 0 && minutos <= META_MAXIMA ? minutos : inicial.metas[materia]
  }

  return {
    apariencia: Object.hasOwn(APARIENCIAS, String(leido.apariencia)) ? (leido.apariencia as Apariencia) : inicial.apariencia,
    paleta: Object.hasOwn(PALETAS, String(leido.paleta)) ? (leido.paleta as Paleta) : inicial.paleta,
    nombres: { CERTIFICACION: nombre('CERTIFICACION'), HOMELAB: nombre('HOMELAB') },
    metas: { CERTIFICACION: meta('CERTIFICACION'), HOMELAB: meta('HOMELAB') },
    examen: typeof leido.examen === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(leido.examen) ? leido.examen : null,
    diasEstudio: Array.isArray(leido.diasEstudio)
      ? DIAS_SEMANA.map((_, i) => i).filter((i) => (leido.diasEstudio as unknown[]).includes(i))
      : inicial.diasEstudio,
    segundos: typeof leido.segundos === 'boolean' ? leido.segundos : inicial.segundos,
  }
}
