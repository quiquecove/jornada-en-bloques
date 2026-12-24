import { useState } from 'react'
import type { Datos } from '../jornada/datos'
import {
  cambioSemanal, diasDeSemana, estudioEntre, previsionExamen, rachas, repartoSemanal, totalEstudio, ultimasSemanas,
} from '../jornada/metricas'
import { aFecha, formatearMinutos, lunesDe, sumarDias } from '../jornada/semana'
import type { TipoBloque } from '../jornada/tipos'
import { resumenUrgencias } from '../jornada/urgencias'
import { Constancia } from './Constancia'
import { GraficoEstudio } from './GraficoEstudio'

const formatoDia = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' })
const formatoDiaCorto = new Intl.DateTimeFormat('es', { weekday: 'short' })
const formatoFecha = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' })
const formatoFechaCorta = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'numeric' })
const formatoSemana = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' })

const SEMANAS = 8
/** El orden separa los colores que peor se distinguen con daltonismo. */
const REPARTO: TipoBloque[] = ['TRABAJO', 'CERTIFICACION', 'HOMELAB', 'DAILY']

interface Props {
  datos: Datos
  hoy: string
  nombres: Record<TipoBloque, string>
}

export function Metricas({ datos, hoy, nombres }: Props) {
  const [fecha, setFecha] = useState(hoy)
  const dias = diasDeSemana(datos, fecha)
  const esActual = lunesDe(fecha) === lunesDe(hoy)
  const total = dias.reduce((suma, dia) => suma + totalEstudio(dia), 0)
  const estudiados = dias.filter((dia) => totalEstudio(dia) > 0).length
  const cambio = cambioSemanal(datos, fecha, hoy)
  const urgencias = resumenUrgencias(datos, dias.map((dia) => dia.fecha))
  const reparto = repartoSemanal(datos, fecha)
  const totalReparto = REPARTO.reduce((suma, tipo) => suma + (reparto[tipo] ?? 0), 0)
  const { metas } = datos.ajustes

  const racha = rachas(datos, hoy)
  const acumulado = estudioEntre(datos, '0000-01-01', hoy)
  const examen = previsionExamen(datos, hoy)

  const comparacion =
    cambio === 0
      ? total === 0
        ? 'Aún no has marcado bloques de estudio'
        : 'Igual que la semana anterior'
      : `${formatearMinutos(Math.abs(cambio))} ${cambio > 0 ? 'más' : 'menos'} que la semana anterior${esActual ? ' a estas alturas' : ''}`

  return (
    <div className="metricas">
      <div className="titulo-vista">
        <div>
          <h2>Semana</h2>
          <p>{formatoSemana.formatRange(aFecha(dias[0]!.fecha), aFecha(dias[6]!.fecha))}</p>
        </div>
        <div className="botones">
          <button type="button" onClick={() => setFecha(sumarDias(fecha, -7))}>
            Anterior
          </button>
          <button type="button" disabled={esActual} onClick={() => setFecha(sumarDias(fecha, 7))}>
            Siguiente
          </button>
          {!esActual && (
            <button type="button" onClick={() => setFecha(hoy)}>
              Ir a esta semana
            </button>
          )}
        </div>
      </div>

      <dl className="cifras">
        <div className="principal-cifra">
          <dt>Estudio</dt>
          <dd>{formatearMinutos(total, '0 min')}</dd>
          <dd className="nota">{comparacion}</dd>
        </div>
        <div>
          <dt>Media por día estudiado</dt>
          <dd>{formatearMinutos(estudiados ? Math.round(total / estudiados) : 0, '0 min')}</dd>
          <dd className="nota">{estudiados === 1 ? '1 día con estudio' : `${estudiados} días con estudio`}</dd>
        </div>
        <div>
          <dt>Urgencias</dt>
          <dd>{urgencias.cantidad}</dd>
          <dd className="nota">
            {urgencias.cantidad > 0 ? `${formatearMinutos(urgencias.minutos, '0 min')} en total, ya descontados del estudio` : 'Sin interrupciones'}
          </dd>
        </div>
      </dl>

      <div className="par">
        <GraficoEstudio
          titulo="Estudio por día"
          nombres={nombres}
          actual={hoy}
          columnas={dias.map((dia) => ({
            ...dia,
            etiqueta: formatoDiaCorto.format(aFecha(dia.fecha)),
            nombre: formatoDia.format(aFecha(dia.fecha)),
          }))}
        />
        <section className="reparto">
          <h3>En qué se fue el tiempo</h3>
          {totalReparto === 0 ? (
            <p className="ayuda">Marca bloques como hechos y aquí verás cuánto se lleva cada cosa.</p>
          ) : (
            <>
              <div className="barra-reparto" aria-hidden="true">
                {REPARTO.filter((tipo) => reparto[tipo]).map((tipo) => (
                  <span key={tipo} className={tipo.toLowerCase()} style={{ flexGrow: reparto[tipo] }} />
                ))}
              </div>
              <dl className="leyenda">
                {REPARTO.filter((tipo) => reparto[tipo]).map((tipo) => (
                  <div key={tipo} className={tipo.toLowerCase()}>
                    <dt>{nombres[tipo]}</dt>
                    <dd>
                      {formatearMinutos(reparto[tipo]!)} <span>{Math.round((reparto[tipo]! / totalReparto) * 100)} %</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>
      </div>

      <h2>Progreso</h2>
      <dl className="cifras">
        <div>
          <dt>Racha</dt>
          <dd>{racha.actual === 1 ? '1 día' : `${racha.actual} días`}</dd>
          <dd className="nota">La mejor: {racha.mejor === 1 ? '1 día' : `${racha.mejor} días`}</dd>
        </div>
        <div>
          <dt>{nombres.CERTIFICACION}, en total</dt>
          <dd>{formatearMinutos(acumulado.CERTIFICACION, '0 min')}</dd>
          {examen && (
            <dd className="nota">
              {examen.previstos === null
                ? 'La previsión para el examen saldrá con tu primera semana completa'
                : `Unas ${Math.round(examen.previstos / 60)} h más antes del examen, a tu ritmo de ${formatearMinutos(examen.ritmo ?? 0, '0 min')} por semana`}
            </dd>
          )}
        </div>
        <div>
          <dt>{nombres.HOMELAB}, en total</dt>
          <dd>{formatearMinutos(acumulado.HOMELAB, '0 min')}</dd>
        </div>
      </dl>

      <div className="par">
        <GraficoEstudio
          titulo="Estudio por semana"
          nombres={nombres}
          actual={lunesDe(hoy)}
          meta={metas.CERTIFICACION + metas.HOMELAB}
          columnas={ultimasSemanas(datos, hoy, SEMANAS).map((semana) => ({
            ...semana,
            etiqueta: formatoFechaCorta.format(aFecha(semana.fecha)),
            nombre: `Semana del ${formatoFecha.format(aFecha(semana.fecha))}`,
          }))}
        />
        <Constancia datos={datos} hoy={hoy} />
      </div>
    </div>
  )
}
