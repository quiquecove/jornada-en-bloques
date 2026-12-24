import { horaASegundos } from './estadoJornada'
import { NOMBRES_TIPO, type BloqueHorario, type TipoBloque } from './tipos'

const MINUTOS_BLOQUE_NUEVO = 50
const ULTIMO_MINUTO = 23 * 60 + 59

const enMinutos = (hora: string) => horaASegundos(hora) / 60

function aHora(minutos: number): string {
  const dosCifras = (n: number) => String(n).padStart(2, '0')
  return `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`
}

/** Minutos del bloque, o null mientras falte una hora o el orden sea incorrecto. */
export function duracion({ inicio, fin }: BloqueHorario): number | null {
  if (!inicio || !fin) return null
  const minutos = enMinutos(fin) - enMinutos(inicio)
  return minutos > 0 ? minutos : null
}

/** Bloque nuevo de 50 minutos a continuación del que acaba más tarde. */
export function crearBloque(bloques: BloqueHorario[]): BloqueHorario {
  const inicio = bloques.reduce((max, { fin }) => (fin > max ? fin : max), '') || '08:30'
  const fin = aHora(Math.min(enMinutos(inicio) + MINUTOS_BLOQUE_NUEVO, ULTIMO_MINUTO))
  return { id: null, ...cambiarTipo('TRABAJO'), inicio, fin }
}

/**
 * Intercambia el bloque de `indice` con el siguiente. Cada uno conserva su duración y el hueco
 * entre ambos, así que el resto del horario no se mueve. Devuelve null si las horas no lo permiten.
 */
export function intercambiarConSiguiente<T extends BloqueHorario>(bloques: T[], indice: number): T[] | null {
  const primero = bloques[indice]
  const segundo = bloques[indice + 1]
  if (!primero || !segundo) return null

  const minutosPrimero = duracion(primero)
  const minutosSegundo = duracion(segundo)
  if (minutosPrimero === null || minutosSegundo === null || segundo.inicio < primero.fin) return null

  const finSegundo = enMinutos(primero.inicio) + minutosSegundo
  const inicioPrimero = enMinutos(segundo.fin) - minutosPrimero
  return [
    ...bloques.slice(0, indice),
    { ...segundo, inicio: primero.inicio, fin: aHora(finSegundo) },
    { ...primero, inicio: aHora(inicioPrimero), fin: segundo.fin },
    ...bloques.slice(indice + 2),
  ]
}

/**
 * Bloque por el que se cambia el de `indice` al moverlo un puesto hacia delante (1) o hacia atrás (-1),
 * o null si no hay. Lo que no es una pausa salta las pausas, para que sigan entre bloque y bloque.
 */
export function vecino(bloques: BloqueHorario[], indice: number, sentido: 1 | -1): number | null {
  const saltaPausas = bloques[indice]?.tipo !== 'PAUSA'
  for (let i = indice + sentido; bloques[i]; i += sentido) {
    if (!saltaPausas || bloques[i]!.tipo !== 'PAUSA') return i
  }
  return null
}

/**
 * Mueve un bloque un puesto. Todos conservan su duración, los huecos no cambian y lo que hay
 * fuera del tramo afectado no se mueve. Espera el horario ordenado y sin solapes.
 */
export function moverBloque<T extends BloqueHorario>(bloques: T[], indice: number, sentido: 1 | -1): T[] | null {
  const otro = vecino(bloques, indice, sentido)
  if (otro === null) return null
  const [desde, hasta] = [Math.min(indice, otro), Math.max(indice, otro)]
  const tramo = bloques.slice(desde, hasta + 1)
  const nuevo = [tramo.at(-1)!, ...tramo.slice(1, -1), tramo[0]!]

  let inicio = enMinutos(tramo[0]!.inicio)
  const recolocado = nuevo.map((bloque, i) => {
    const fin = inicio + enMinutos(bloque.fin) - enMinutos(bloque.inicio)
    const movido = { ...bloque, inicio: aHora(inicio), fin: aHora(fin) }
    const siguiente = tramo[i + 1]
    if (siguiente) inicio = fin + enMinutos(siguiente.inicio) - enMinutos(tramo[i]!.fin)
    return movido
  })
  return [...bloques.slice(0, desde), ...recolocado, ...bloques.slice(hasta + 1)]
}

/** Al elegir un tipo, el bloque toma su nombre. */
export function cambiarTipo(tipo: TipoBloque, nombres = NOMBRES_TIPO): Pick<BloqueHorario, 'tipo' | 'titulo'> {
  return { tipo, titulo: nombres[tipo] }
}

/** Si se escribe el nombre de un tipo, el bloque pasa a ser de ese tipo; si no, conserva el suyo. */
export function cambiarTitulo(
  bloque: BloqueHorario,
  titulo: string,
  nombres = NOMBRES_TIPO,
): Pick<BloqueHorario, 'tipo' | 'titulo'> {
  const escrito = titulo.trim().toLowerCase()
  const tipos = Object.keys(NOMBRES_TIPO) as TipoBloque[]
  return { titulo, tipo: tipos.find((tipo) => nombres[tipo].toLowerCase() === escrito) ?? bloque.tipo }
}
