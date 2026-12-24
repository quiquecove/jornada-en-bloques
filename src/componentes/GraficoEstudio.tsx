import { useState } from 'react'
import { MATERIAS } from '../jornada/ajustes'
import { totalEstudio, type Periodo } from '../jornada/metricas'
import { formatearMinutos } from '../jornada/semana'
import type { TipoBloque } from '../jornada/tipos'

export interface Columna extends Periodo {
  etiqueta: string
  /** Texto completo para el detalle y la tabla. */
  nombre: string
}

interface Props {
  titulo: string
  columnas: Columna[]
  nombres: Record<TipoBloque, string>
  /** Fecha de la columna que se resalta. */
  actual?: string
  /** Minutos de la línea de meta, si la hay. */
  meta?: number
}

/** Marcas del eje en horas redondas, con cuatro tramos como mucho. */
function marcasDelEje(maximo: number): number[] {
  const horas = Math.max(1, Math.ceil(maximo / 60))
  const paso = [1, 2, 5, 10, 20, 50].find((p) => horas / p <= 4) ?? 100
  return Array.from({ length: Math.ceil(horas / paso) + 1 }, (_, i) => i * paso)
}

export function GraficoEstudio({ titulo, columnas, nombres, actual, meta = 0 }: Props) {
  const [elegida, setElegida] = useState<string | null>(null)
  const marcas = marcasDelEje(Math.max(meta, ...columnas.map(totalEstudio)))
  const tope = marcas.at(-1)! * 60
  const alto = (minutos: number) => `${(minutos / tope) * 100}%`

  return (
    <figure className="grafico">
      <figcaption>
        <h3>{titulo}</h3>
        <ul className="claves">
          {MATERIAS.map((materia) => (
            <li key={materia} className={materia.toLowerCase()}>
              {nombres[materia]}
            </li>
          ))}
        </ul>
      </figcaption>
      <div className="lienzo">
        {marcas.map((h) => (
          <span key={h} className="marca" style={{ bottom: alto(h * 60) }}>
            <span>{h} h</span>
          </span>
        ))}
        <div className="columnas">
          {columnas.map((columna, i) => (
            <div
              key={columna.fecha}
              className="columna"
              tabIndex={0}
              role="img"
              aria-label={`${columna.nombre}: ${MATERIAS.map((m) => `${nombres[m]} ${formatearMinutos(columna[m], '0 min')}`).join(', ')}`}
              onPointerEnter={() => setElegida(columna.fecha)}
              onPointerLeave={() => setElegida(null)}
              onFocus={() => setElegida(columna.fecha)}
              onBlur={() => setElegida(null)}
            >
              <div className="barra" style={{ height: alto(totalEstudio(columna)) }}>
                {MATERIAS.toReversed()
                  .filter((m) => columna[m] > 0)
                  .map((m) => (
                    <span key={m} className={m.toLowerCase()} style={{ flexGrow: columna[m] }} />
                  ))}
              </div>
              {elegida === columna.fecha && (
                <div className={`globo${i >= columnas.length / 2 ? ' a-la-izquierda' : ''}`} aria-hidden="true">
                  <strong>{formatearMinutos(totalEstudio(columna), 'Sin estudio')}</strong>
                  <span>{columna.nombre}</span>
                  {MATERIAS.filter((m) => columna[m] > 0).map((m) => (
                    <span key={m} className={`clave ${m.toLowerCase()}`}>
                      {formatearMinutos(columna[m])} de {nombres[m]}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {meta > 0 && (
          <span className="linea-meta" style={{ bottom: alto(meta) }}>
            <span>Meta: {formatearMinutos(meta)}</span>
          </span>
        )}
      </div>
      <div className="etiquetas" aria-hidden="true">
        {columnas.map((columna) => (
          <span key={columna.fecha} className={columna.fecha === actual ? 'ahora' : undefined}>
            {columna.etiqueta}
          </span>
        ))}
      </div>
      <details>
        <summary>Ver como tabla</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Periodo</th>
              {MATERIAS.map((m) => (
                <th key={m} scope="col">
                  {nombres[m]}
                </th>
              ))}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {columnas.map((columna) => (
              <tr key={columna.fecha}>
                <th scope="row">{columna.nombre}</th>
                {MATERIAS.map((m) => (
                  <td key={m}>{formatearMinutos(columna[m])}</td>
                ))}
                <td>{formatearMinutos(totalEstudio(columna))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
