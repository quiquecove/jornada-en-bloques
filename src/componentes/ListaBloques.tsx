import type { CSSProperties } from 'react'
import { duracion, vecino } from '../jornada/horario'
import { esDescanso, type Bloque } from '../jornada/tipos'
import { useArrastre } from '../jornada/useArrastre'

interface Props {
  bloques: Bloque[]
  idActual: number | null
  alAlternarHecho: (bloque: Bloque) => void
  alMover: (bloque: Bloque, sentido: 1 | -1) => void
}

export function ListaBloques({ bloques, idActual, alAlternarHecho, alMover }: Props) {
  const { lista, arrastrada, empezar } = useArrastre<Bloque, HTMLOListElement>({
    filas: bloques,
    clave: (bloque) => bloque.id,
    vecino: (indice, sentido) => vecino(bloques, indice, sentido),
    mover: (indice, sentido) => alMover(bloques[indice]!, sentido),
  })

  return (
    <ol className="bloques" ref={lista}>
      {bloques.map((bloque) => {
        const esActual = bloque.id === idActual
        return (
          <li
            key={bloque.id}
            className={`bloque ${bloque.tipo.toLowerCase()}${esActual ? ' actual' : ''}${bloque.hecho ? ' hecho' : ''}${bloque.id === arrastrada ? ' arrastrada' : ''}`}
            style={{ '--minutos': duracion(bloque) ?? 0 } as CSSProperties}
            aria-current={esActual ? 'time' : undefined}
          >
            <button
              type="button"
              className="asa"
              aria-label={`Mover ${bloque.titulo}, ${bloque.inicio}. Usa las flechas arriba y abajo`}
              onPointerDown={(e) => empezar(e, bloque.id)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                e.preventDefault()
                alMover(bloque, e.key === 'ArrowUp' ? -1 : 1)
              }}
            >
              ⠿
            </button>
            <span className="horas">
              {bloque.inicio} – {bloque.fin}
            </span>
            <span className="titulo">{bloque.titulo}</span>
            {esActual && <span className="etiqueta">Ahora</span>}
            {!esDescanso(bloque.tipo) && (
              <label className="marcar">
                <span>Hecho</span>
                <input
                  type="checkbox"
                  checked={bloque.hecho}
                  onChange={() => alAlternarHecho(bloque)}
                  aria-label={`${bloque.titulo}, ${bloque.inicio}, hecho`}
                />
              </label>
            )}
          </li>
        )
      })}
    </ol>
  )
}
