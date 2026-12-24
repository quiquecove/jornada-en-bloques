import type { CSSProperties } from 'react'
import { duracion } from '../jornada/horario'
import { esDescanso, type Bloque } from '../jornada/tipos'

interface Props {
  bloques: Bloque[]
  idActual: number | null
  alAlternarHecho: (bloque: Bloque) => void
}

export function ListaBloques({ bloques, idActual, alAlternarHecho }: Props) {
  return (
    <ol className="bloques">
      {bloques.map((bloque) => {
        const esActual = bloque.id === idActual
        return (
          <li
            key={bloque.id}
            className={`bloque ${bloque.tipo.toLowerCase()}${esActual ? ' actual' : ''}${bloque.hecho ? ' hecho' : ''}`}
            style={{ '--minutos': duracion(bloque) ?? 0 } as CSSProperties}
            aria-current={esActual ? 'time' : undefined}
          >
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
