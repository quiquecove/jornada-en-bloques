import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

const MARGEN_DESPLAZAMIENTO = 90
const PIXELES_POR_FOTOGRAMA = 9

/**
 * Reordena una lista arrastrando, con ratón, dedo o lápiz.
 * `intercambiar(i)` cambia la fila i por la siguiente, o no hace nada si no se puede.
 */
export function useArrastre<T extends { clave: number }>(filas: T[], intercambiar: (indice: number) => void) {
  const [arrastrada, setArrastrada] = useState<number | null>(null)
  const lista = useRef<HTMLOListElement>(null)
  const y = useRef(0)
  const actual = useRef({ filas, intercambiar })

  useLayoutEffect(() => {
    actual.current = { filas, intercambiar }
  })

  useEffect(() => {
    if (arrastrada === null) return
    let fotograma: number

    const recolocar = () => {
      // Cerca de los bordes la página se desplaza, porque la lista no cabe en pantalla.
      if (y.current < MARGEN_DESPLAZAMIENTO) window.scrollBy(0, -PIXELES_POR_FOTOGRAMA)
      if (y.current > window.innerHeight - MARGEN_DESPLAZAMIENTO) window.scrollBy(0, PIXELES_POR_FOTOGRAMA)

      const { filas, intercambiar } = actual.current
      const indice = filas.findIndex((fila) => fila.clave === arrastrada)
      const centro = (i: number) => {
        const caja = lista.current?.children[i]?.getBoundingClientRect()
        return caja && caja.top + caja.height / 2
      }
      const anterior = centro(indice - 1)
      const siguiente = centro(indice + 1)
      if (anterior !== undefined && y.current < anterior) intercambiar(indice - 1)
      else if (siguiente !== undefined && y.current > siguiente) intercambiar(indice)

      fotograma = requestAnimationFrame(recolocar)
    }

    // Se escucha en window porque al reordenar se mueve el propio elemento arrastrado.
    const mover = (evento: globalThis.PointerEvent) => {
      y.current = evento.clientY
    }
    const soltar = () => setArrastrada(null)

    fotograma = requestAnimationFrame(recolocar)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      cancelAnimationFrame(fotograma)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [arrastrada])

  const empezar = (evento: PointerEvent, clave: number) => {
    if (evento.button !== 0) return
    evento.preventDefault() // Evita que se seleccione texto al arrastrar.
    y.current = evento.clientY
    setArrastrada(clave)
  }

  return { lista, arrastrada, empezar }
}
