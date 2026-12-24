import { MATERIAS } from '../jornada/ajustes'
import type { Datos } from '../jornada/datos'
import { estudioEntre, previsionExamen, rachas } from '../jornada/metricas'
import { formatearMinutos, lunesDe } from '../jornada/semana'
import type { TipoBloque } from '../jornada/tipos'

interface Props {
  datos: Datos
  hoy: string
  nombres: Record<TipoBloque, string>
  alAjustar: () => void
}

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/** Cada ladrillo es una hora de la meta; se rellena al marcar bloques como hechos. */
export function MetasSemana({ datos, hoy, nombres, alAjustar }: Props) {
  const { metas } = datos.ajustes
  const hecho = estudioEntre(datos, lunesDe(hoy), hoy)
  const racha = rachas(datos, hoy).actual
  const examen = previsionExamen(datos, hoy)

  return (
    <section className="metas">
      <h2>Esta semana</h2>
      {MATERIAS.filter((materia) => metas[materia] > 0).map((materia) => {
        const horas = Math.ceil(metas[materia] / 60)
        return (
          <div key={materia} className={`meta ${materia.toLowerCase()}`}>
            <p>
              <strong>{nombres[materia]}</strong>
              <span>
                {hecho[materia] >= metas[materia] ? 'Meta cumplida: ' : ''}
                {formatearMinutos(hecho[materia], '0 min')} de {formatearMinutos(metas[materia])}
              </span>
            </p>
            <div className="ladrillos" aria-hidden="true">
              {Array.from({ length: horas }, (_, i) => {
                const capacidad = Math.min(60, metas[materia] - i * 60)
                const lleno = Math.min(1, Math.max(0, (hecho[materia] - i * 60) / capacidad))
                return (
                  <span key={i} style={{ flexGrow: capacidad }}>
                    <span style={{ transform: `scaleX(${lleno})` }} />
                  </span>
                )
              })}
            </div>
          </div>
        )
      })}
      <p>
        {racha > 0 ? `Llevas ${cuantos(racha, 'día', 'días seguidos')} estudiando.` : 'Marca un bloque de estudio para empezar una racha.'}
        {examen && (examen.dias === 0 ? ' El examen es hoy.' : ` ${examen.dias === 1 ? 'Falta' : 'Faltan'} ${cuantos(examen.dias, 'día', 'días')} para el examen.`)}
      </p>
      <button type="button" className="enlace" onClick={alAjustar}>
        Cambiar metas y examen
      </button>
    </section>
  )
}
