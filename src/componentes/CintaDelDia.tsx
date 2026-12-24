import { horaASegundos } from '../jornada/estadoJornada'
import { vecino } from '../jornada/horario'
import type { Bloque } from '../jornada/tipos'
import { useArrastre } from '../jornada/useArrastre'

interface Props {
  bloques: Bloque[]
  segundosAhora: number
  alMover: (bloque: Bloque, sentido: 1 | -1) => void
}

/** El día a escala: cada bloque ocupa según lo que dura. La lista permite lo mismo con texto y teclado. */
export function CintaDelDia({ bloques, segundosAhora, alMover }: Props) {
  const { lista, arrastrada, empezar } = useArrastre<Bloque, HTMLDivElement>({
    filas: bloques,
    clave: (bloque) => bloque.id,
    vecino: (indice, sentido) => vecino(bloques, indice, sentido),
    mover: (indice, sentido) => alMover(bloques[indice]!, sentido),
    eje: 'x',
  })
  const primero = bloques[0]
  const ultimo = bloques.at(-1)
  if (!primero || !ultimo) return null

  const inicio = horaASegundos(primero.inicio)
  const total = horaASegundos(ultimo.fin) - inicio
  const posicion = (segundos: number) => `${((segundos - inicio) / total) * 100}%`
  const horas = Array.from({ length: 24 }, (_, h) => h).filter((h) => h * 3600 >= inicio && h * 3600 <= inicio + total)
  const enJornada = segundosAhora >= inicio && segundosAhora <= inicio + total

  return (
    <div className="cinta" aria-hidden="true">
      <div className="pista" ref={lista}>
        {bloques.map((b) => (
          <span
            key={b.id}
            className={`tramo-dia ${b.tipo.toLowerCase()}${b.hecho ? ' hecho' : ''}${b.id === arrastrada ? ' arrastrada' : ''}`}
            title={`${b.titulo}, ${b.inicio} – ${b.fin}`}
            onPointerDown={(e) => empezar(e, b.id)}
            style={{
              left: posicion(horaASegundos(b.inicio)),
              width: `calc(${((horaASegundos(b.fin) - horaASegundos(b.inicio)) / total) * 100}% - 2px)`,
            }}
          />
        ))}
        {enJornada && <span className="aguja" style={{ left: posicion(segundosAhora) }} />}
      </div>
      <div className="horas-dia">
        {horas.map((h) => (
          <span key={h} style={{ left: posicion(h * 3600) }}>
            {h}
          </span>
        ))}
      </div>
    </div>
  )
}
