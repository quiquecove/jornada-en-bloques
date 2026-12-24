import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

const MARGEN_DESPLAZAMIENTO = 90
const PIXELES_POR_FOTOGRAMA = 9

export interface Arrastre<T> {
  filas: T[]
  clave: (fila: T) => number
  /** Índice de la fila por la que se cambia la de `indice` en ese sentido, o null si no hay. */
  vecino: (indice: number, sentido: 1 | -1) => number | null
  mover: (indice: number, sentido: 1 | -1) => void
  eje?: 'x' | 'y'
}

/**
 * Reordena arrastrando, con ratón, dedo o lápiz. Los elementos deben ser los primeros hijos
 * del contenedor al que se asigna `lista`, en el orden de `filas`.
 */
export function useArrastre<T, E extends HTMLElement>({ filas, clave, vecino, mover, eje = 'y' }: Arrastre<T>) {
  const [arrastrada, setArrastrada] = useState<number | null>(null)
  const lista = useRef<E>(null)
  const puntero = useRef(0)
  const actual = useRef({ filas, clave, vecino, mover })

  useLayoutEffect(() => {
    actual.current = { filas, clave, vecino, mover }
  })

  useEffect(() => {
    if (arrastrada === null) return
    let fotograma: number

    const recolocar = () => {
      // Cerca de los bordes la página se desplaza, porque la lista no cabe en pantalla.
      if (eje === 'y') {
        if (puntero.current < MARGEN_DESPLAZAMIENTO) window.scrollBy(0, -PIXELES_POR_FOTOGRAMA)
        if (puntero.current > window.innerHeight - MARGEN_DESPLAZAMIENTO) window.scrollBy(0, PIXELES_POR_FOTOGRAMA)
      }

      const { filas, clave, vecino, mover } = actual.current
      const indice = filas.findIndex((fila) => clave(fila) === arrastrada)
      const centro = (i: number | null) => {
        const caja = i === null ? undefined : lista.current?.children[i]?.getBoundingClientRect()
        if (!caja) return null
        return eje === 'y' ? caja.top + caja.height / 2 : caja.left + caja.width / 2
      }
      const anterior = centro(vecino(indice, -1))
      const siguiente = centro(vecino(indice, 1))
      if (anterior !== null && puntero.current < anterior) mover(indice, -1)
      else if (siguiente !== null && puntero.current > siguiente) mover(indice, 1)

      fotograma = requestAnimationFrame(recolocar)
    }

    // Se escucha en window porque al reordenar se mueve el propio elemento arrastrado.
    const seguir = (evento: globalThis.PointerEvent) => {
      puntero.current = eje === 'y' ? evento.clientY : evento.clientX
    }
    const soltar = () => setArrastrada(null)

    fotograma = requestAnimationFrame(recolocar)
    window.addEventListener('pointermove', seguir)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      cancelAnimationFrame(fotograma)
      window.removeEventListener('pointermove', seguir)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [arrastrada, eje])

  const empezar = (evento: PointerEvent, clave: number) => {
    if (evento.button !== 0) return
    evento.preventDefault() // Evita que se seleccione texto al arrastrar.
    puntero.current = eje === 'y' ? evento.clientY : evento.clientX
    setArrastrada(clave)
  }

  return { lista, arrastrada, empezar }
}
